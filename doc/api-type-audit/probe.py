"""少量只读请求核查旧项目来源的原始类型；不执行下载或逐篇元数据补查。"""

import json
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from pathlib import Path
from xml.etree import ElementTree as ET

import requests


OUT = Path(__file__).with_name("results.json")
UA = {"User-Agent": "PaperFetcher-TypeAudit/1.0 (small metadata-only sample)"}
ATOM = {"a": "http://www.w3.org/2005/Atom", "x": "http://arxiv.org/schemas/atom"}
# Windows 终端默认编码不一定为 UTF-8，统一编码以保留中文路径和公开标题。
sys.stdout.reconfigure(encoding="utf-8")


def summarize(kind, payload):
    """只留可核对类型的公开字段，避免保存整篇摘要、文件列表等无关内容。"""
    if kind == "openalex":
        return [{"id": x.get("id"), "title": x.get("title"), "type": x.get("type"),
                 "source": (x.get("primary_location") or {}).get("source")}
                for x in payload["results"]]
    if kind == "openalex_types":
        return payload["group_by"]
    if kind == "crossref":
        return [{k: x.get(k) for k in ("DOI", "title", "type", "subtype", "container-title", "event")}
                for x in payload["message"]["items"]]
    if kind == "crossref_types":
        return payload["message"]["items"]
    if kind == "arxiv":
        return [{"id": x.findtext("a:id", namespaces=ATOM),
                 "title": x.findtext("a:title", namespaces=ATOM),
                 "journal_ref": x.findtext("x:journal_ref", namespaces=ATOM),
                 "doi": x.findtext("x:doi", namespaces=ATOM)}
                for x in payload.findall("a:entry", ATOM)]
    if kind == "epmc":
        return [{k: x.get(k) for k in ("id", "source", "title", "pubTypeList", "journalInfo", "publisher", "bookOrReportDetails")}
                for x in payload["resultList"]["result"]]
    if kind == "pubmed_ids":
        return payload["esearchresult"]["idlist"]
    if kind == "pubmed":
        return [{"record_tag": x.tag, "pmid": x.findtext(".//PMID"),
                 "title": "".join(x.find(".//ArticleTitle").itertext()) if x.find(".//ArticleTitle") is not None else None,
                 "publication_types": [t.text for t in x.findall(".//PublicationType")],
                 "journal": x.findtext(".//Journal/Title")}
                for x in list(payload)]
    if kind == "dblp":
        hits = payload["result"]["hits"].get("hit", [])
        return [x["info"] for x in hits]
    if kind == "doaj":
        return [{"id": x.get("id"), "title": x["bibjson"].get("title"),
                 "journal": x["bibjson"].get("journal"), "keys": sorted(x["bibjson"])}
                for x in payload["results"]]
    if kind == "osf":
        return [{"id": x.get("id"), "resource_type": x.get("type"),
                 "attributes": {k: x["attributes"].get(k) for k in
                                ("title", "doi", "article_doi", "is_published", "date_withdrawn")}}
                for x in payload["data"]]
    if kind == "hal":
        return {"samples": payload["response"]["docs"], "facets": payload.get("facet_counts")}
    if kind == "zenodo":
        return {"samples": [{"id": x.get("id"), "title": x["metadata"].get("title"),
                            "resource_type": x["metadata"].get("resource_type")}
                           for x in payload["hits"]["hits"]], "aggregations": payload.get("aggregations")}
    raise ValueError(f"Unknown parser: {kind}")


def get(label, url, params, kind):
    """每次只请求少量记录；HTTP 成功后仍验证实际 JSON/XML 结构。"""
    result = {"label": label, "endpoint": url, "params": params,
              "started_at": datetime.now(timezone.utc).isoformat()}
    start = time.monotonic()
    try:
        response = requests.get(url, params=params, headers=UA, timeout=(10, 20))
        result.update(http_status=response.status_code, content_type=response.headers.get("Content-Type"))
        response.raise_for_status()
        payload = ET.fromstring(response.content) if kind in {"arxiv", "pubmed"} else response.json()
        result.update(status="ok", data=summarize(kind, payload))
    except (requests.RequestException, ValueError, KeyError, TypeError, ET.ParseError) as exc:
        # 仅记录异常种类；不把可能包含凭据或代理信息的异常 URL 写入文件。
        result.update(status="failed", error=type(exc).__name__)
    result["seconds"] = round(time.monotonic() - start, 2)
    print(f"{label}: {result['status']} HTTP {result.get('http_status', '-')} ({result['seconds']}s)", flush=True)
    return result


def run_group(specs):
    """同一服务串行访问；遇到限流或拒绝后不再请求该服务。"""
    results = []
    for spec in specs:
        if results:
            time.sleep(1)
        result = get(*spec)
        results.append(result)
        if result.get("http_status") in {401, 403, 429}:
            break
    return results


def pubmed_group():
    result = get("PubMed search", "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi",
                 {"db": "pubmed", "term": "cancer", "retstart": 0, "retmax": 5, "retmode": "json"}, "pubmed_ids")
    results = [result]
    if result["status"] == "ok" and result["data"]:
        time.sleep(1)
        results.append(get("PubMed fetch", "https://eutils.ncbi.nlm.nih.gov/entrez/eutils/efetch.fcgi",
                           {"db": "pubmed", "id": ",".join(result["data"]), "retmode": "xml"}, "pubmed"))
    return results


def main():
    groups = [
        [("OpenAlex old search", "https://api.openalex.org/works", {"search": "machine learning", "page": 1, "per-page": 10}, "openalex"),
         ("OpenAlex type groups", "https://api.openalex.org/works", {"search": "machine learning", "group_by": "type", "per-page": 100}, "openalex_types")],
        [("Crossref old search", "https://api.crossref.org/works", {"query.bibliographic": "machine learning", "offset": 0, "rows": 5, "filter": "type:journal-article"}, "crossref"),
         ("Crossref type catalog", "https://api.crossref.org/types", {}, "crossref_types")],
        [("arXiv old search", "https://export.arxiv.org/api/query", {"search_query": 'all:"machine learning"', "start": 0, "max_results": 5, "sortBy": "relevance", "sortOrder": "descending"}, "arxiv")],
        [("Europe PMC old search", "https://www.ebi.ac.uk/europepmc/webservices/rest/search", {"query": "cancer", "format": "json", "resultType": "core", "page": 1, "pageSize": 5}, "epmc")]
        + [(f"{name} via Europe PMC", "https://www.ebi.ac.uk/europepmc/webservices/rest/search", {"query": f'(cancer) AND SRC:PPR AND PUBLISHER:"{name}"', "format": "json", "resultType": "core", "page": 1, "pageSize": 2}, "epmc") for name in ("bioRxiv", "medRxiv", "ChemRxiv", "Research Square")],
        [("DBLP old search", "https://dblp.org/search/publ/api", {"q": "machine learning", "format": "json", "f": 0, "h": 10}, "dblp")],
        [("DOAJ old search", "https://doaj.org/api/search/articles/machine%20learning", {"page": 1, "pageSize": 5}, "doaj")],
        [(label, endpoint, {"filter[title]": "learning", "page": 1, "page[size]": 2}, "osf") for label, endpoint in
         (("OSF old search", "https://api.osf.io/v2/preprints/"),
          ("PsyArXiv old search", "https://api.osf.io/v2/providers/preprints/psyarxiv/preprints/"),
          ("SocArXiv old search", "https://api.osf.io/v2/providers/preprints/socarxiv/preprints/"))],
        [("HAL old search plus type field", "https://api.archives-ouvertes.fr/search/", {"q": "machine learning", "fq": "docType_s:UNDEFINED", "wt": "json", "start": 0, "rows": 5, "sort": "score desc", "fl": "halId_s,title_s,docType_s,docSubType_s"}, "hal"),
         ("HAL unrestricted type facets", "https://api.archives-ouvertes.fr/search/", {"q": "*:*", "wt": "json", "rows": 0, "facet": "true", "facet.field": "docType_s", "facet.limit": 100}, "hal")],
        [("Zenodo old search", "https://zenodo.org/api/records", {"q": "machine learning", "type": "publication", "subtype": "preprint", "page": 1, "size": 5, "sort": "bestmatch"}, "zenodo")],
    ]
    results = []
    # 不并发访问同一宿主；全局最多四个请求，失败不自动重试。
    with ThreadPoolExecutor(max_workers=4) as pool:
        jobs = [pool.submit(run_group, group) for group in groups]
        jobs.append(pool.submit(pubmed_group))
        for job in as_completed(jobs):
            results.extend(job.result())
    assert len(results) >= 10 and all(r["status"] in {"ok", "failed"} for r in results)
    OUT.write_text(json.dumps({"checked_at_utc": datetime.now(timezone.utc).isoformat(),
                               "note": "Small samples; observed types are not an exhaustive capability list.",
                               "results": results}, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Saved {len(results)} responses to {OUT}", flush=True)


if __name__ == "__main__":
    main()
