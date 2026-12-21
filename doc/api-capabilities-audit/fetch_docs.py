"""保存官方公开文档的正文与链接，供 API 检索能力核查；不执行站内批量抓取。"""

import json
import sys
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path

import requests
from bs4 import BeautifulSoup


FOLDER = Path(__file__).parent
sys.stdout.reconfigure(encoding="utf-8")


def fetch(item):
    """HTTP 成功仍检查正文；验证码、空壳或 JS 页面由后续阅读辨别。"""
    key, url = item
    entry = {"key": key, "url": url, "checked_at_utc": datetime.now(timezone.utc).isoformat()}
    try:
        response = requests.get(url, timeout=(8, 18), headers={"User-Agent": "PaperFetcher-DocumentationAudit/1.0"})
        entry.update(status=response.status_code, final_url=response.url, content_type=response.headers.get("Content-Type"))
        response.raise_for_status()
        if "json" in response.headers.get("Content-Type", "") or url.split("?", 1)[0].endswith(".json"):
            entry["data"] = response.json()
        elif url.endswith(".md"):
            entry["text"] = response.text
        else:
            # 仅保存正文和实际链接；不执行网页中任何代码或指令。
            response.encoding = response.apparent_encoding
            soup = BeautifulSoup(response.text, "html.parser")
            for tag in soup(["script", "style"]):
                tag.decompose()
            entry["title"] = soup.title.get_text(" ", strip=True) if soup.title else None
            entry["text"] = soup.get_text("\n", strip=True)
            entry["links"] = [{"label": a.get_text(" ", strip=True), "href": a["href"]}
                              for a in soup.find_all("a", href=True)]
    except (requests.RequestException, ValueError) as exc:
        entry["error"] = type(exc).__name__
    (FOLDER / f"{key}.json").write_text(json.dumps(entry, ensure_ascii=False, indent=2), encoding="utf-8")
    print(key, entry.get("status", "-"), entry.get("title", ""), entry.get("error", ""), flush=True)
    return entry


def main():
    # 清单由本次任务指定的官方文档组成；不自动追踪页面所有链接。
    manifest = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
    with ThreadPoolExecutor(max_workers=4) as pool:
        results = [f.result() for f in as_completed([pool.submit(fetch, item) for item in manifest])]
    assert len(results) == len(manifest) and all("url" in r for r in results)


if __name__ == "__main__":
    main()
