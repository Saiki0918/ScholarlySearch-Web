"""从已保存的官方词表生成能力报告，避免手工漏掉类型或把不同计数口径混在一起。"""

import json
from collections import Counter
from pathlib import Path


ROOT = Path(__file__).parent
REPORT = ROOT.parent / "各平台API检索能力清单.md"


def load(key):
    return json.loads((ROOT / f"{key}.json").read_text(encoding="utf-8"))


def table(headers, rows):
    """保留官方英文原值；换行与竖线转义后再放进 Markdown 表格。"""
    def cell(value):
        return str(value).replace("|", "\\|").replace("\n", " ")

    return "\n".join([
        "| " + " | ".join(headers) + " |",
        "| " + " | ".join("---" for _ in headers) + " |",
        *("| " + " | ".join(map(cell, row)) + " |" for row in rows),
    ]) + "\n"


parts = ["""# 旧项目各平台 API 检索能力清单

核查日期：2026-11-05。本清单按后续统一检索方案整理，保留 **12 个入口，对应 10 套底层检索 API**。本报告记录官方 API 的公开能力，同时说明旧项目 `D:/项目/paper-fetcher` 实际上用了哪一部分；不代表这些能力已经在重构项目中实现，也不代表本次对全部端点做了联调。

本报告区分三件事：

- **检索对象**：返回的是论文记录、作者档案、期刊目录，还是机构、项目。能按作者找论文，不等于能搜索独立作者档案。
- **文献／资源类型**：期刊文章、会议论文、预印本、图书、数据集等。对取得完整官方词表的平台，逐项保留官方原值，不压缩为项目的三个展示组。
- **检索字段／条件**：标题、作者名、期刊名、DOI、日期等。返回某字段，不自动表示 API 支持按该字段搜索。字段举例不会计入“文献类型数”；完整字段模型与参数以各节官方链接为准。

**完整性边界**：OpenAlex、Crossref、PubMed、HAL、Zenodo 已取得可完整枚举的类型清单；arXiv、DOAJ、OSF 没有在已读文档中提供同口径的互斥论文载体词表。Europe PMC 的完整类型词表、DBLP 部分搜索参数未核实，不补造总数。

## 1. 总览：检索 API

点击接口可查看完整 API 地址。`{关键词}`、`{ID}` 等为参数占位符，使用时需替换并进行 URL 编码。**没有**表示未提供对应的专用接口／字段；**未核实**表示现有证据不足，不等于没有。

### 1.1 搜索论文与独立目录

“期刊目录／会议目录／作者目录”直接返回对应对象；按期刊、会议或作者查论文的 API 单列在下一表。

| 平台 | 论文检索 API | 期刊目录 API | 会议目录 API | 作者／用户目录 API |
| --- | --- | --- | --- | --- |
| OpenAlex | [`/works?search={关键词}`](https://api.openalex.org/works?search={keyword}) | [`/sources?search={期刊名}&filter=type:journal`](https://api.openalex.org/sources?search={journal}&filter=type:journal) | [`/sources?search={会议名}&filter=type:conference`](https://api.openalex.org/sources?search={conference}&filter=type:conference) | [`/authors?search={作者名}`](https://api.openalex.org/authors?search={author}) |
| Crossref | [`/works?query.bibliographic={关键词}`](https://api.crossref.org/works?query.bibliographic={keyword}) | [`/journals?query={期刊名}`](https://api.crossref.org/journals?query={journal}) | 没有 | 没有 |
| arXiv | [`/api/query?search_query=all:{关键词}`](https://export.arxiv.org/api/query?search_query=all:{keyword}) | 没有 | 没有 | 没有 |
| Europe PMC | [`/rest/search?query={关键词}&format=json`](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query={keyword}&format=json) | 未核实 | 未核实 | 未核实 |
| PubMed | [`/entrez/eutils/esearch.fcgi?db=pubmed&term={关键词}`](https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term={keyword}) | 没有 | 没有 | 没有 |
| DBLP | [`/search/publ/api?q={关键词}&format=json`](https://dblp.org/search/publ/api?q={keyword}&format=json) | [`/search/venue/api?q={期刊名}&format=json`](https://dblp.org/search/venue/api?q={journal}&format=json)（未核实） | [`/search/venue/api?q={会议名}&format=json`](https://dblp.org/search/venue/api?q={conference}&format=json)（未核实） | [`/search/author/api?q={作者名}&format=json`](https://dblp.org/search/author/api?q={author}&format=json)（未核实） |
| DOAJ | [`/api/search/articles/{关键词}`](https://doaj.org/api/search/articles/{keyword}) | [`/api/search/journals/{期刊名}`](https://doaj.org/api/search/journals/{journal}) | 没有 | 没有 |
| OSF | [`/v2/preprints/`](https://api.osf.io/v2/preprints/) | 没有 | 没有 | [`/v2/users/?filter[full_name]={姓名}`](https://api.osf.io/v2/users/?filter%5Bfull_name%5D={name}) |
| PsyArXiv | [`/v2/providers/preprints/psyarxiv/preprints/`](https://api.osf.io/v2/providers/preprints/psyarxiv/preprints/) | 没有 | 没有 | 没有 |
| SocArXiv | [`/v2/providers/preprints/socarxiv/preprints/`](https://api.osf.io/v2/providers/preprints/socarxiv/preprints/) | 没有 | 没有 | 没有 |
| HAL | [`/search/?q={关键词}&wt=json`](https://api.archives-ouvertes.fr/search/?q={keyword}&wt=json) | [`/ref/journal/?q={期刊名}&wt=json`](https://api.archives-ouvertes.fr/ref/journal/?q={journal}&wt=json) | 没有 | [`/ref/author/?q={作者名}&wt=json`](https://api.archives-ouvertes.fr/ref/author/?q={author}&wt=json) |
| Zenodo | [`/api/records?q={关键词}`](https://zenodo.org/api/records?q={keyword}) | 没有 | 没有 | 没有 |

OSF 三个 preprints 入口在旧实现中追加 `filter[title]={关键词}`；官方规范没有明确列出该过滤字段，文档／实现差异见 OSF 一节。PubMed 的 ESearch 返回文献 ID，详情使用 ESummary／EFetch；NLM Catalog 是另一个数据库。OSF 的 users 返回 OSF 用户。

### 1.2 按期刊、会议、作者查论文

本表所有接口都返回论文记录或文献 ID，不返回期刊、会议、作者档案。数据库 ID、ISSN 等占位符可由来源目录或已有记录取得。

| 平台 | 按期刊查论文 API | 按会议查论文 API | 按作者查论文 API |
| --- | --- | --- | --- |
| OpenAlex | [`/works?filter=locations.source.id:{期刊ID}`](https://api.openalex.org/works?filter=locations.source.id:{journal_id}) | [`/works?filter=locations.source.id:{会议来源ID}`](https://api.openalex.org/works?filter=locations.source.id:{conference_id}) | [`/works?filter=authorships.author.id:{作者ID}`](https://api.openalex.org/works?filter=authorships.author.id:{author_id}) |
| Crossref | [`/journals/{ISSN}/works`](https://api.crossref.org/journals/{issn}/works) | [`/works?query.container-title={会议录名}&filter=type:proceedings-article`](https://api.crossref.org/works?query.container-title={proceedings}&filter=type:proceedings-article) | [`/works?query.author={作者名}`](https://api.crossref.org/works?query.author={author}) |
| arXiv | [`/api/query?search_query=jr:{期刊引用}`](https://export.arxiv.org/api/query?search_query=jr:{journal_reference}) | 没有 | [`/api/query?search_query=au:{作者名}`](https://export.arxiv.org/api/query?search_query=au:{author}) |
| Europe PMC | [`/rest/search?query=JOURNAL:"{期刊名}"&format=json`](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=JOURNAL:%22{journal}%22&format=json) | 没有 | [`/rest/search?query=AUTH:"{作者名}"&format=json`](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=AUTH:%22{author}%22&format=json) |
| PubMed | [`/entrez/eutils/esearch.fcgi?db=pubmed&term={期刊名}[ta]`](https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term={journal}%5Bta%5D) | 没有 | [`/entrez/eutils/esearch.fcgi?db=pubmed&term={作者名}[au]`](https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term={author}%5Bau%5D) |
| DBLP | 未核实 | 未核实 | [`/pid/{作者PID}.xml`](https://dblp.org/pid/{author_pid}.xml) |
| DOAJ | [`/api/search/articles/issn:{ISSN}`](https://doaj.org/api/search/articles/issn:{issn}) | 没有 | [`/api/search/articles/bibjson.author.name:"{作者名}"`](https://doaj.org/api/search/articles/bibjson.author.name:%22{author}%22) |
| OSF | 没有 | 没有 | 没有 |
| PsyArXiv | 没有 | 没有 | 没有 |
| SocArXiv | 没有 | 没有 | 没有 |
| HAL | [`/search/?q=journalTitle_t:"{期刊名}"&wt=json`](https://api.archives-ouvertes.fr/search/?q=journalTitle_t:%22{journal}%22&wt=json) | [`/search/?q=conferenceTitle_t:"{会议名}"&wt=json`](https://api.archives-ouvertes.fr/search/?q=conferenceTitle_t:%22{conference}%22&wt=json) | [`/search/?q=authFullName_t:"{作者名}"&wt=json`](https://api.archives-ouvertes.fr/search/?q=authFullName_t:%22{author}%22&wt=json) |
| Zenodo | 未核实 | 未核实 | 未核实 |

12 个入口对应的 **10 套底层检索 API**：OpenAlex、Crossref、arXiv、Europe PMC、PubMed、DBLP、DOAJ、OSF、HAL、Zenodo。PsyArXiv、SocArXiv 共用 OSF；统一搜索时可由 OSF 接口覆盖，不需要按平台增加筛选项。

## 2. OpenAlex

官方来源：[API 首页](https://help.openalex.org/api/)、[端点完整目录](https://help.openalex.org/api/endpoints/)、[Work types](https://help.openalex.org/data/work-types/)、[Source types](https://help.openalex.org/data/source-types/)。

### 2.1 检索对象与辅助端点

核心实体 **7 类**：

| 对象 | 端点 | 意义 |
| --- | --- | --- |
| Works | `/works` | 论文及其他学术作品 |
| Authors | `/authors` | 独立作者记录 |
| Sources | `/sources` | 期刊、会议、仓储等来源 |
| Institutions | `/institutions` | 大学、企业等机构 |
| Publishers | `/publishers` | 出版机构 |
| Funders | `/funders` | 资助机构 |
| Awards | `/awards` | 具体资助／项目记录 |

官方端点索引还列出以下分组，逐项保留，**不把它们全部算成论文搜索库**：

| 官方分组 | 数量 | 完整端点清单 |
| --- | --- | --- |
| Component | 2 | `/locations`、`/raw-affiliation-strings` |
| Aboutness | 8 | `/topics`、`/subfields`、`/fields`、`/domains`、`/keywords`、`/sdgs`、`/study-designs`、`/concepts`（已弃用） |
| Vocabulary | 9 | `/work-types`、`/source-types`、`/institution-types`、`/countries`、`/continents`、`/languages`、`/licenses`、`/indexes`、`/source-lists` |
| Special-purpose | 5 | `/autocomplete/{entity}`、`/text`、`/collections`、`/curations`、`/saved-searches` |

例如 `/text` 为文本标注主题，`/curations` 为纠正数据，不能理解成两个新增文献类型。各端点是否支持自由文本、过滤、聚合或写入，以对应端点文档为准；有列表端点不代表拥有完全相同的搜索参数。

### 2.2 官方 works 类型：25 类

"""]

openalex_types = {
    "article": "研究文章，通常发表于期刊", "book": "图书／专著", "book-chapter": "图书章节",
    "book-review": "书评", "conference-abstract": "会议摘要", "conference-paper": "完整会议论文",
    "data-paper": "数据论文", "dataset": "数据集", "dissertation": "学位论文",
    "editorial": "社论／评论性文章", "erratum": "勘误", "letter": "读者来信／回应",
    "libguides": "图书馆研究指南", "other": "其他作品", "paratext": "出版包装、目录等副文本",
    "peer-review": "同行评审记录", "preprint": "预印本", "reference-entry": "工具书／参考条目",
    "report": "报告", "retraction": "撤稿通知", "review": "综述文章", "software": "软件",
    "software-paper": "软件论文", "standard": "标准", "supplementary-materials": "补充材料",
}
assert len(openalex_types) == 25
parts.append(table(["官方 type", "中文含义"], [(f"`{k}`", v) for k, v in openalex_types.items()]))
parts.append("""
官方说明新增加的 `book-review`、`conference-abstract`、`conference-paper`、`data-paper`、`software-paper` 覆盖仍可能很低或为零。因此“类型已定义”不能理解成该类数据已经完整。

来源目录 `sources` 的受控类型为 **6 类**：`journal`（期刊）、`repository`（仓储）、`ebook platform`（电子图书平台）、`book series`（图书丛书）、`conference`（会议来源）、`other`（其他）。官方还提示部分记录会出现 `type: metadata`，但它**不在上述 6 项注册词表内**。

### 2.3 对项目的意义

能分别搜索论文、作者、期刊／会议来源；找作者后可以用作者 ID 查其作品，找来源后可以按来源 ID 筛作品。旧项目只用了 works 搜索，没有实现上述其他目录搜索。

## 3. Crossref

官方来源：[REST API 官方仓库](https://github.com/CrossRef/rest-api-doc)、[官方 README 原文](https://raw.githubusercontent.com/CrossRef/rest-api-doc/master/README.md)、[实时类型目录](https://api.crossref.org/types)。

### 3.1 检索对象

README 的 Resource components 明列 **6 个主组件**：

| 对象 | 端点 | 能查询什么 |
| --- | --- | --- |
| Works | `/works` | DOI 作品元数据 |
| Funders | `/funders` | 资助机构 |
| Members | `/members` | Crossref 注册会员／元数据提交机构，不能简单等同所有出版社 |
| Prefixes | `/prefixes/{prefix}` | DOI 前缀及其关联信息；支持按前缀取 works |
| Types | `/types` | 作品类型词表；按某类型取 works |
| Journals | `/journals` | 期刊目录及期刊元数据；可按 ISSN 取 works |

端点表另外列 `/licenses` 许可证清单。它是辅助资源，不是第七个论文库。

按范围查作品的官方组合还包括：`/funders/{id}/works`、`/types/{id}/works`、`/prefixes/{prefix}/works`、`/members/{id}/works`、`/journals/{issn}/works`。

### 3.2 字段查询：8 个

| 参数 | 搜索什么 |
| --- | --- |
| `query.container-title` | 载体名称，例如期刊名、会议录名称；结果仍是 works |
| `query.author` | 作者姓名 |
| `query.editor` | 编辑姓名 |
| `query.chair` | 主席姓名 |
| `query.translator` | 译者姓名 |
| `query.contributor` | 作者、编辑、主席、译者的综合姓名字段 |
| `query.bibliographic` | 综合书目信息，包含标题、作者、ISSN、出版年份 |
| `query.affiliation` | 贡献者所属机构 |

另有通用 `query`。`query.title` 已弃用，应使用 `query.bibliographic`。没有在该 API 目录中列出独立 `/authors` 或 `/conferences` 搜索集合。

### 3.3 官方 types：30 类

""")

crossref_cn = {
    "book-section": "图书节段", "monograph": "专著", "report-component": "报告组成部分", "report": "报告",
    "peer-review": "同行评审记录", "book-track": "图书音轨／分轨内容", "journal-article": "期刊文章",
    "book-part": "图书部分", "other": "其他", "book": "图书", "journal-volume": "期刊卷",
    "book-set": "图书套装", "reference-entry": "参考条目", "proceedings-article": "会议录文章",
    "journal": "期刊整体", "component": "附属组件", "book-chapter": "图书章节",
    "proceedings-series": "会议录系列", "report-series": "报告系列", "proceedings": "会议录整体",
    "database": "数据库", "standard": "标准", "reference-book": "参考工具书",
    "posted-content": "发布稿件，预印本是其中一种", "journal-issue": "期刊期次", "dissertation": "学位论文",
    "grant": "资助记录", "dataset": "数据集", "book-series": "图书丛书", "edited-book": "编著图书",
}
crossref = load("crossref_types")["data"]["message"]["items"]
assert len(crossref) == 30 and set(crossref_cn) == {x["id"] for x in crossref}
parts.append(table(["官方 id", "官方 label", "中文含义"], [(f'`{x["id"]}`', x["label"], crossref_cn[x["id"]]) for x in crossref]))
parts.append("""
`posted-content` 不能全部直接标为预印本，要继续判断 subtype。`journal`、`journal-volume`、`journal-issue`、`proceedings` 代表载体或整卷，不应当成一篇普通论文。

**旧项目限制**：请求固定 `filter=type:journal-article`。代码中的 `supported_types` 虽还列出 `proceedings-article`、`posted-content`，但该白名单不会撤销请求本身的期刊限定。因此旧项目当前没有实际把 Crossref 的全部 30 类纳入搜索。

## 4. arXiv

官方来源：[API User's Manual](https://info.arxiv.org/help/api/user-manual.html)。

主要检索对象为 **1 个集合：arXiv 托管的稿件记录**，入口 `/api/query`。作者、期刊、分类是查稿件的条件，不是独立作者／期刊数据库端点。

官方 Query Construction 表列 **9 个查询前缀**：

| 前缀 | 含义 |
| --- | --- |
| `ti` | 标题 |
| `au` | 作者 |
| `abs` | 摘要 |
| `co` | 备注 |
| `jr` | journal reference，正式发表引用字符串 |
| `cat` | arXiv 学科分类 |
| `rn` | 报告号 |
| `id` | arXiv 标识；批量／指定 ID 查询还可用 `id_list` |
| `all` | 上述字段的综合查询 |

另有 `submittedDate` 日期范围语法，支持 AND、OR、ANDNOT，排序为 `relevance`、`lastUpdatedDate`、`submittedDate`。

**类型边界**：没有在此手册中给出“期刊论文／会议论文／预印本”这样的互斥类型词表。arXiv 稿件可能已经正式发表并带 `journal_ref`、DOI；仅凭 API 来自 arXiv 不能断言没有正式发表版本，也不能凭 `jr` 字段把 arXiv 变成覆盖所有期刊的期刊数据库。

旧项目：检索该稿件集合，没有独立作者档案或来源目录搜索。

## 5. Europe PMC

官方来源：[REST 文档入口](https://europepmc.org/RestfulWebService)、[搜索帮助](https://europepmc.org/Help)、[已成功读取的官方检索字段目录](https://www.ebi.ac.uk/europepmc/webservices/rest/fields?format=json)、[官方组织 epmc-tools](https://github.com/EuropePMC/epmc-tools)。

### 5.1 已确认与未核实的范围

旧项目调用 REST `/search`，返回文献记录，可用作者、期刊、出版者、文献类型、日期、标识符等条件搜索。官方字段目录存在 `PUB_TYPE`，但它没有同时给出该字段所有允许的类型值。**不能把下述字段数写成文献类型数，也不能把 Europe PMC 的类型清单直接照抄成 PubMed 的 82 类。**

官方工具仓库还明确提及文章、资助与标注 API，以及 OAI-PMH 元数据采集；这些是不同服务。由于主 REST 文档和帮助页本轮返回 403，本报告不声称已穷尽整个 Europe PMC 所有服务、文献类型及参数。已确认的字段如下；完整原值在附录 B。

| 检索方向 | 官方字段 |
| --- | --- |
| 标题／摘要 | `TITLE`、`ABSTRACT`、`TITLE_ABS` |
| 作者 | `AUTH`、`AUTHORID`、`AUTHORID_TYPE`、`AUTH_FIRST`、`AUTH_LAST`、`AUTH_COLLECTIVE_LIST` |
| 期刊／出版来源 | `JOURNAL`、`ISSN`、`ESSN`、`PUBLISHER`、`PARENT_TITLE`、`SERIES_NAME` |
| 类型／来源 | `PUB_TYPE`、`SRC` |
| 精确标识 | `DOI`、`EXT_ID`、`PMCID`、`ISBN` |
| 日期 | `FIRST_PDATE`、`E_PDATE`、`P_PDATE`、`PUB_YEAR`、`FIRST_IDATE`、`UPDATE_DATE` |
| 访问和资源情况 | `OPEN_ACCESS`、`HAS_PDF`、`HAS_ABSTRACT`、`HAS_PREPRINT`、`HAS_PUBLISHED_VERSION`、`HAS_DATA` |
| 机构／资助 | `AFF`、`ORG_ID`、`GRANT_ID`、`GRANT_AGENCY`、`GRANT_AGENCY_ID` |
| 引用关系 | `CITED`、`CITES`、`REFFED_BY` |

以上方向不是互斥论文载体类别。没有读到完整独立作者／期刊／会议目录搜索规范，不能把文献的 `AUTH` 或 `JOURNAL` 字段当成已经确认的作者档案或期刊目录端点。

## 6. PubMed

官方来源：[PubMed User Guide](https://pubmed.ncbi.nlm.nih.gov/help/)、[E-utilities 手册入口](https://www.ncbi.nlm.nih.gov/books/NBK25501/)。本轮成功读取的是 PubMed User Guide；E-utilities 手册返回验证码，不能据此声称已读完该手册。

### 6.1 能搜索什么

旧项目通过 NCBI E-utilities 的 `db=pubmed` 检索**文献记录**。官方 Help 列出的来源为 MEDLINE、PubMed Central、NCBI Bookshelf：

- 期刊中的研究文章、综述、病例报告、来信、社论、评论等。
- NIH Preprint Pilot 纳入的部分预印本；可用 `preprint[pt]` 查询，不能理解成全面覆盖所有预印本平台。
- Bookshelf 的图书和部分章节。

PubMed 官方说明个别会议摘要属于范围之外。词表中仍有 `Conference Proceedings`，这表示相应记录可被标注和检索，**不表示 PubMed 是完整的跨学科会议论文库**。

### 6.2 作者、期刊和内容条件

可按作者 `[au]`、作者标识 `[auid]`、期刊 `[ta]`、NLM 期刊 ID `[jid]`、标题 `[ti]`、标题摘要 `[tiab]`、文献类型 `[pt]`、出版日期 `[dp]`、机构 `[ad]`、MeSH 主题 `[mh]` 等查文献。官方 Search field tags 表的 **51 项**在附录 A 完整保留。

这些不是独立作者／期刊记录搜索。NCBI 另有 [NLM Catalog](https://www.ncbi.nlm.nih.gov/nlmcatalog/) 数据库；旧项目 `db=pubmed` 没有因此自动接入期刊目录。

### 6.3 官方 Publication Types：82 项

这是 PubMed Help 明确列出的全部 **82 项标签**，包括内容类型、研究设计、出版形式与资助标记。一个记录可以有多个标签，不能把它们当成 82 个互斥载体。`*` 表示停止给新记录分配、旧记录仍可检索的类型。`Journal Article` 后的默认值说明不属于类型名称。

""")

pubmed_text = load("pubmed")["text"]
pubmed_types = [x.strip() for x in pubmed_text[pubmed_text.index("Adaptive Clinical Trial", 100000):pubmed_text.index("PubMed coverage", 110000)].splitlines() if x.strip()]
assert len(pubmed_types) == 82
pubmed_types = [x.split(" (Default value", 1)[0] for x in pubmed_types]
pubmed_cn = [
    "适应性临床试验", "致辞／演说", "自传", "书目", "传记", "病例报告", "临床研讨会", "临床研究", "临床试验",
    "Ⅰ期临床试验", "Ⅱ期临床试验", "Ⅲ期临床试验", "Ⅳ期临床试验", "临床试验方案", "兽医临床试验",
    "汇编作品", "评论", "比较研究", "会议录", "共识声明", "NIH 共识发展会议", "对照临床试验",
    "更正后重新发表的文章", "数据集", "词典", "名录", "重复发表", "社论", "电子补充材料", "英文摘要",
    "等效性试验", "评价研究", "证据综合", "关注声明", "纪念文集", "政府出版物", "指南", "历史文章",
    "交互教程", "访谈", "导言性期刊文章", "期刊文章", "讲座", "法律案例", "法规", "来信", "Meta 分析",
    "多中心研究", "网络 Meta 分析", "新闻", "报纸文章", "观察性研究", "兽医观察性研究", "总体概述",
    "患者教育材料", "期刊索引", "个人叙述", "肖像", "实践指南", "实用性临床试验", "预印本", "已发表勘误",
    "随机对照试验", "兽医随机对照试验", "美国复苏与再投资法资助", "NIH 外部资助", "NIH 内部资助",
    "非美国政府资助", "美国政府非公共卫生署资助", "美国政府公共卫生署资助", "被撤稿文献", "撤稿通知",
    "综述", "科研诚信审查", "范围综述", "奠基性文章", "系统综述", "技术报告", "双生子研究", "验证研究",
    "视听媒体", "网络播报",
]
assert len(pubmed_cn) == len(pubmed_types)
parts.append(table(["序号", "官方 Publication Type", "中文含义"], [(i, a, b) for i, (a, b) in enumerate(zip(pubmed_types, pubmed_cn), 1)]))
parts.append("""
## 7. DBLP

官方来源：[搜索 API FAQ](https://dblp.org/faq/13501473.html)、[XML DTD](https://dblp.org/xml/dblp.dtd)、[作者与单篇元数据 API 官方说明](https://blog.dblp.org/2020/08/18/new-dblp-url-scheme-and-api-changes/)、[SPARQL API 官方说明](https://blog.dblp.org/2024/09/09/introducing-our-public-sparql-query-service/)。

### 7.1 检索对象与本轮核实情况

| 接口／服务 | 对象 | 本轮证据边界 |
| --- | --- | --- |
| `/search/publ/api` | 文献搜索 | 旧项目使用此接口；本轮搜索 FAQ 未能读到有效正文 |
| `/search/author/api` | 作者搜索入口 | 路径已识别，本轮请求超时；当前完整参数未核实 |
| `/search/venue/api` | 期刊／会议等 venue 搜索入口 | 路径已识别，本轮收到反爬页；当前完整参数未核实 |
| `/pid/{person-PID}.{format}` | 某位作者的书目 | 官方博客已确认，可导出 XML、RSS、BibTeX、RIS；这是指定作者书目获取，不是关键词搜索 |
| `/rec/{publication-key}.{format}` | 单篇元数据 | 官方博客已确认，支持 XML、BibTeX 等格式 |
| `https://sparql.dblp.org/sparql` | 知识图谱关系查询 | 官方确认，可查询文献、作者及关系，并结合开放引用；旧项目未使用 |

不能将以上 6 行写成“6 类论文”。本轮对搜索 FAQ／搜索端点存在访问限制，因此不声称已完整核实简单搜索 API 的类型标签和参数。

### 7.2 官方 DTD 的完整根记录：10 类，其中 9 类不是 person

本轮 DTD 请求 HTTP 200，但通用 HTML 提取器未保留 DTD 声明；下列结构依据项目此前保存的同一官方 DTD 原文核对。完整原文保存在 [此前证据](api-type-audit/additional-references.json)。它是 **XML 数据模型**，不直接等同 JSON 搜索结果中的 `type` 展示标签。

| DTD 元素 | 中文含义 | 说明 |
| --- | --- | --- |
| `article` | 期刊文章 | 文献记录 |
| `inproceedings` | 会议／研讨会论文 | 单篇 |
| `proceedings` | 会议录 | 整体或编纂记录 |
| `book` | 图书 | 文献记录 |
| `incollection` | 图书／文集中章节 | 单篇章节 |
| `phdthesis` | 博士论文 | 学位论文 |
| `mastersthesis` | 硕士论文 | 学位论文 |
| `www` | 非正式／其他网络出版物 | 具体解释需结合记录元数据；不等同所有互联网网页 |
| `data` | 数据及研究产物记录 | 不应自动当普通论文 |
| `person` | 人物／作者记录 | 与上面 9 类分开计数 |

DBLP 以计算机领域书目为主，不是覆盖所有领域会议的目录。旧项目只使用文献搜索，没有接入作者档案搜索、venue 目录或 SPARQL。

## 8. DOAJ

官方来源：[API v4 文档与 Search API 使用说明](https://doaj.org/api/v4/docs)。

公开关键词搜索有 **2 个集合**：

| 集合 | 典型端点 | 搜索内容 |
| --- | --- | --- |
| Journals | `/api/search/journals/{search_query}` | DOAJ 收录的开放获取期刊目录 |
| Articles | `/api/search/articles/{search_query}` | 已提交并收录的 OA 期刊文章元数据 |

作者可作为文章 BibJSON 元数据字段检索，形式为 `bibjson.author.name:...`，结果仍是文章；没有独立 author 搜索集合。本轮用官方 articles API 小样本请求 `bibjson.author.name:"Smith"`（`pageSize=1`），已取得有效文章与匹配作者，见 [请求证据](api-capabilities-audit/doaj_author_query.json)。文章也可按期刊 ISSN 检索。原生 API 没有在公开搜索集合中列会议目录或通用预印本库。

官方给出的方便查询的短字段名称全部如下，**并非全部原始字段**：

| 对象 | 数量 | 全部短字段 |
| --- | --- | --- |
| 期刊 | 4 | `title`、`issn`、`publisher`、`license` |
| 文章 | 5 | `title`、`doi`、`issn`、`publisher`、`abstract` |

其他原始字段可按 BibJSON 点路径查询；精确匹配支持 `.exact`，但不能把 `.exact` 直接附到上述短字段替代名。已知自己出版者账号时另可用 `username` 查自己的公开期刊记录；它不构成公开用户名／作者目录。

官方 API 还有申请、提交、修改、批量处理等功能，它们是数据维护操作，不是新增可搜索论文类别。已读文档没有提供“研究文章／综述／病例”等完整受控文章类型词表，因此不人为填写一个类型总数。

旧项目：只调用 articles，没有使用 journals 目录搜索。

## 9. OSF

官方来源：[Developer Portal](https://developer.osf.io/)、[官方完整 OpenAPI／Swagger 规范](https://developer.osf.io/swagger.json)。官网是 JS 页面，本轮实际读取的是其引用的规范文件。

### 9.1 研究内容与身份对象

| 对象 | 端点（相对 `/v2`） | 能取得什么 |
| --- | --- | --- |
| Nodes | `/nodes/` | OSF 项目及组件；可按标题、描述、标签、贡献者过滤 |
| Preprints | `/preprints/` | 各 provider 的预印本记录 |
| Registrations | `/registrations/` | 已冻结的注册研究记录；可按标题、描述、标签、贡献者过滤 |
| Users | `/users/` | OSF 注册用户，不是所有论文作者的全球消歧档案 |
| Institutions | `/institutions/` | 经核实的机构记录 |
| Collections | `/collections/` | 公开或当前用户相关的合集，权限依规范而定 |
| Resources | `/resources/` | 与注册研究关联的资源；不能理解成无条件搜索全站所有文件 |

预印本不应与项目文件、研究注册、数据附件混为同一文献类型。规范没有给 preprints 提供“期刊／会议／预印本”互斥载体表。

### 9.2 规范明确列出的预印本过滤字段：5 个

`id`、`is_published`、`date_created`、`date_modified`、`provider`。

provider 专属 preprints 端点的过滤说明同样列这 5 个。旧代码使用 `filter[title]`；这是旧实现及此前联调观察，**不在本轮读到的这份规范过滤字段表里**。因此不能把“官方明确列出 title”当成事实；实际支持与文档遗漏需进一步对照验证。

其他与项目相关的官方过滤清单：

| 对象 | 规范明确列出的全部字段 |
| --- | --- |
| Nodes（12 个） | `id`、`title`、`category`、`description`、`public`、`tags`、`date_created`、`date_modified`、`root`、`parent`、`preprint`、`contributors` |
| Registrations（11 个） | `id`、`title`、`category`、`description`、`public`、`tags`、`date_created`、`date_modified`、`root`、`parent`、`contributors` |
| Users（5 个） | `id`、`full_name`、`given_name`、`middle_name`、`family_name` |
| Institutions（3 个） | `id`、`name`、`auth_url` |
| Preprint providers（3 个） | `id`、`name`、`description` |
| Taxonomies（3 个） | `id`、`parents`、`text` |

### 9.3 其他目录与管理能力：保留完整顶层清单

为避免漏掉官网列出的其他资源，下表枚举规范中**不含路径参数的全部 25 个 GET 集合**，不计根 `/`。这不是全部嵌套端点数，也不是 25 个匿名可搜索论文库；管理资源可能需要身份与权限。

""")

osf_cn = {
    "/addons/": "可用附加服务", "/citations/styles/": "引文格式", "/licenses/": "许可证",
    "/actions/": "操作日志", "/institutions/": "机构", "/schemas/registrations/": "研究注册表单模板",
    "/schema_responses/": "注册表单响应", "/nodes/": "项目／组件", "/preprints/": "预印本",
    "/providers/preprints/": "预印本服务提供者", "/registrations/": "注册研究",
    "/providers/registrations/": "研究注册服务提供者", "/draft_registrations/": "注册研究草稿",
    "/taxonomies/": "分类词表", "/users/": "用户", "/collections/": "合集",
    "/providers/collections/": "合集服务提供者", "/resources/": "注册研究关联资源",
    "/subjects/": "学科主题", "/subscriptions/": "通知订阅", "/regions/": "存储区域",
    "/tokens/": "个人访问 token", "/applications/": "已注册应用", "/scopes/": "OAuth 权限范围",
    "/actions/reviews/": "审核操作",
}
osf_paths = load("osf_spec")["data"]["paths"]
osf_root_gets = [k for k, v in osf_paths.items() if "{" not in k and k != "/" and "get" in v]
assert len(osf_root_gets) == 25 and set(osf_root_gets) == set(osf_cn)
parts.append(table(["序号", "相对 `/v2` 路径", "对象"], [(i, f"`{k}`", osf_cn[k]) for i, k in enumerate(osf_root_gets, 1)]))
parts.append("""
旧项目只用 preprints，没有连接 OSF 项目搜索、注册研究搜索、用户搜索或其他顶层资源。OSF 不应统一称为“只有预印本的平台”。

## 10. PsyArXiv

官方来源：[OSF 官方 PsyArXiv provider 记录](https://api.osf.io/v2/providers/preprints/psyarxiv/)、[OSF API 规范](https://developer.osf.io/swagger.json)。

provider 明确描述为心理科学预印本服务。旧项目使用 `/v2/providers/preprints/psyarxiv/preprints/`，是 OSF preprints 集合的社区范围限定，**不是另一套独立 API**。

按这条接口取得的是稿件记录；可关联贡献者、文件、学科和许可等。没有在 provider 规范中列独立期刊／会议目录，也没有给该 provider 单独列出完整稿件载体类型词表。OSF 的项目、注册、用户功能不能自动全算成 PsyArXiv 独有的搜索类别。

过滤字段与上节 preprints 的官方 5 项相同，`filter[title]` 的文档／实现差异同样适用。

## 11. SocArXiv

官方来源：[SocArXiv 官网](https://socopen.org/)、[官方 FAQ](https://socopen.org/frequently-asked-questions/)、[OSF SocArXiv provider](https://api.osf.io/v2/providers/preprints/socarxiv/)。

官方 FAQ 明列 **3 个稿件阶段**：

| 官方称谓 | 含义 |
| --- | --- |
| Working papers | 工作论文，研究仍可能继续修改 |
| Preprints | 正式发表前公开的稿件 |
| Post-prints | 已完成发表后的稿件版本；能否上传取决于许可 |

它们是服务接受的稿件阶段，**不是已确认 API 提供 3 个可独立过滤的类型代码**。FAQ 还说明数据和代码可通过关联 OSF project 提供，这不表示 provider preprints 搜索直接返回全站数据集。

旧项目使用 `/v2/providers/preprints/socarxiv/preprints/`，同样共享 OSF。没有在该 provider 文档中列独立期刊、会议、作者档案搜索；预印本过滤能力及 title 文档差异见 OSF 一节。

## 12. HAL

官方来源：[Search API](https://api.archives-ouvertes.fr/docs/search)、[参考目录完整索引](https://api.archives-ouvertes.fr/docs/ref)、[完整字段模型](https://api.archives-ouvertes.fr/docs/search/?schema=fields#fields)、[官方实时 doctype](https://api.archives-ouvertes.fr/ref/doctype/?wt=json&rows=100)。

### 12.1 文献搜索与独立参考目录

文献搜索主接口为 `/search/`。能按标题、摘要、作者、期刊、会议名、学科、DOI、年份、文献类型查询。例如 `authFullName_t`、`journalTitle_t`、`conferenceTitle_t`、`docType_s`；这些是字段示例，完整字段与是否可索引以官方字段模型为准。

独立参考目录官方列 **11 个**：

| 目录 | 路径 | 对象 |
| --- | --- | --- |
| anrproject | `/ref/anrproject` | 法国 ANR 资助项目 |
| author | `/ref/author` | 作者 |
| authorstructure | `/search/authorstructure` | 作者与机构的关联 |
| europeanproject | `/ref/europeanproject` | 欧洲资助项目 |
| doctype | `/ref/doctype` | 文献类型 |
| domain | `/ref/domain` | 学科领域 |
| instance | `/ref/instance` | HAL 门户实例 |
| journal | `/ref/journal` | 期刊目录 |
| metadata | `/ref/metadata` | 元数据定义 |
| metadatalist | `/ref/metadatalist` | 元数据列表 |
| structure | `/ref/structure` | 研究机构／组织 |

未在这份参考目录中列独立 conference 目录；按 `conferenceTitle_t` 查会议文献与独立会议实体搜索是两件事。

### 12.2 官方 doctype：31 个顶层类型

""")

hal_cn = {
    "ART": "期刊文章", "COMM": "会议交流／会议报告", "POSTER": "会议海报", "PROCEEDINGS": "会议录",
    "ISSUE": "期刊专刊／特刊", "OUV": "图书", "COUV": "图书章节", "BLOG": "科学博客文章",
    "NOTICE": "百科全书／词典条目", "TRAD": "翻译", "PATENT": "专利", "OTHER": "其他科学出版物",
    "UNDEFINED": "预印本／工作论文", "REPORT": "报告", "THESE": "博士学位论文", "HDR": "法国指导研究资格论文",
    "LECTURE": "课程材料", "MEM": "学生论文", "IMG": "图片", "VIDEO": "视频", "SON": "声音／音频",
    "MAP": "地图", "SOFTWARE": "软件", "PRESCONF": "学术活动相关材料", "CREPORT": "报告章节",
    "ETABTHESE": "机构学位论文", "MEMLIC": "学士阶段论文（接口标签尚未本地化）", "NOTE": "阅读笔记",
    "OTHERREPORT": "其他报告、研讨会、工作坊材料", "REPACT": "活动报告", "SYNTHESE": "综合说明／综述笔记",
    "ARTREV": "综述文章", "DATAPAPER": "数据论文", "BOOKREVIEW": "书评", "CRIT": "校勘／评注版",
    "MANUAL": "手册／教材", "SYNTOUV": "综合性著作", "DICTIONARY": "词典／百科全书",
    "PREPRINT": "预印本", "WORKINGPAPER": "工作论文", "RESREPORT": "研究报告", "TECHREPORT": "技术报告",
    "FUNDREPORT": "合同／项目报告", "EXPERTREPORT": "集体专家报告", "DMP": "数据管理计划",
    "RESPROT": "研究方案", "PHOTOGRAPHY": "摄影", "DRAWING": "绘图", "ILLUSTRATION": "插图",
    "GRAVURE": "版画", "GRAPHICS": "计算机合成图像",
}
hal = load("hal_types")["data"]["response"]["result"]["doc"]
assert len(hal) == 31
parts.append(table(["代码", "官方法文标签", "中文含义"], [(f'`{x["str"][0]}`', x["str"][1], hal_cn[x["str"][0]]) for x in hal]))
parts.append("\n官方响应还列出以下全部子类：**25 个父子关系项、20 个不同子类代码**。`REPORT` 与 `CREPORT` 共用部分子类代码，按父级保留，不把重复关系算成新的代码。\n\n")
hal_children = [(x["str"][0], y["str"][0], y["str"][1]) for x in hal for y in x.get("arr", {}).get("doc", [])]
assert len(hal_children) == 25 and len({x[1] for x in hal_children}) == 20
parts.append(table(["父级", "子类代码", "官方标签", "中文含义"], [(f"`{a}`", f"`{b}`", c, hal_cn[b]) for a, b, c in hal_children]))
parts.append("""
顶层和子类一共 **56 个层级项、51 个不同代码**；它们不构成 56 个互斥论文载体。`COMM` 描述会议交流，不必然有完整会议论文全文；具体仍看记录。

**旧项目限制**：固定 `fq=docType_s:UNDEFINED`，只取预印本／工作论文范围；这不是 HAL 的全部能力。

## 13. Zenodo

官方来源：[Developer 文档](https://developers.zenodo.org/)、[当前实时资源类型词表](https://zenodo.org/api/vocabularies/resourcetypes?size=100)。

### 13.1 搜索对象

开发文档入口列出 **5 种资源搜索方向**：Records、Communities、Funders、Grants、Licenses。其中 records 是公开资源记录，其余分别为社区、资助机构、资助项目和许可证。文档对部分辅助对象的展开程度不同，不能据此保证所有路径及参数在当前版本完全相同。

`/api/deposit/depositions` 用于当前用户的上传／草稿管理，不是另一个全库论文搜索接口。OAI-PMH 和导出文件是采集／批量获取方式，不是新的论文类型。

记录可按 `q` 表达式与资源类型、社区等条件检索；标题、作者 creators、期刊、会议等属于记录元数据。应按当前版本字段映射构造具体字段查询。已读 API 文档没有列出独立全球作者档案、权威期刊目录或会议目录搜索集合；下表中的 `publication-journal` 只是仓储资源类型，不能当成权威期刊实体 API。

### 13.2 当前官方资源词表：43 项，13 个大类

本轮实时词表返回 `hits.total=43`，实际读取 43 条，无下一页链接。按 `props.type` 分为 **13 个大类**；43 项包含 13 个大类本身和 30 个子类，不是 43 种论文。

""")

zenodo = load("zenodo_types")["data"]
zenodo_hits = zenodo["hits"]["hits"]
assert zenodo["hits"]["total"] == len(zenodo_hits) == 43 and not zenodo.get("links", {}).get("next")
zenodo_cn = {
    "publication-annotationcollection": "标注集合", "publication-book": "图书", "publication-section": "图书章节",
    "software-computationalnotebook": "计算笔记本", "publication-conferencepaper": "会议论文",
    "publication-conferenceproceeding": "会议录", "publication-datapaper": "数据论文", "dataset": "数据集",
    "image-diagram": "示意图", "image-drawing": "绘图", "event": "事件／活动", "image-figure": "图件",
    "image": "图片", "publication-journal": "期刊资源", "publication-article": "期刊文章", "lesson": "课程材料",
    "model": "模型", "image-other": "其他图片", "other": "其他资源", "publication-other": "其他出版物",
    "publication-datamanagementplan": "成果管理计划", "publication-patent": "专利", "publication-peerreview": "同行评审",
    "image-photo": "照片", "physicalobject": "实物", "image-plot": "数据图", "poster": "海报",
    "publication-preprint": "预印本", "presentation": "演示／报告", "publication-deliverable": "项目交付物",
    "publication-milestone": "项目里程碑", "publication-proposal": "提案", "publication": "出版物",
    "publication-report": "报告", "software": "软件", "publication-softwaredocumentation": "软件文档",
    "publication-standard": "标准", "publication-taxonomictreatment": "生物分类学处理",
    "publication-technicalnote": "技术说明", "publication-dissertation": "学位论文", "video": "视频／音频",
    "workflow": "工作流", "publication-workingpaper": "工作论文",
}
assert {x["id"] for x in zenodo_hits} == set(zenodo_cn)
counts = Counter(x["props"]["type"] for x in zenodo_hits)
assert len(counts) == 13
parts.append(table(["大类", "该大类下词表项数（含自身）"], [(f"`{k}`", v) for k, v in sorted(counts.items())]))
parts.append("\n完整 43 项如下，使用当前词表原始 ID；这些 ID 不应不经版本转换就直接填入旧版 `subtype` 参数。\n\n")
parts.append(table(["当前官方 id", "官方英文名称", "中文含义", "大类"], [(f'`{x["id"]}`', x["title"]["en"], zenodo_cn[x["id"]], f'`{x["props"]["type"]}`') for x in zenodo_hits]))
parts.append("""
### 13.3 开发文档仍列有旧版上传类型

为区分当前词表与旧版兼容接口，保留旧文档全部枚举：

| 旧版字段 | 数量 | 官方全部值 |
| --- | --- | --- |
| `upload_type` | 10 | `publication`、`poster`、`presentation`、`dataset`、`image`、`video`、`software`、`lesson`、`physicalobject`、`other` |
| `publication_type` | 18 | `annotationcollection`、`book`、`section`、`conferencepaper`、`datamanagementplan`、`article`、`patent`、`preprint`、`deliverable`、`milestone`、`proposal`、`report`、`softwaredocumentation`、`taxonomictreatment`、`technicalnote`、`thesis`、`workingpaper`、`other` |
| `image_type` | 6 | `figure`、`plot`、`drawing`、`diagram`、`photo`、`other` |

这三行是不同层级，不能相加成 34 个互斥大类；也不能忽略当前 43 项词表中新增的内容。

**旧项目限制**：固定 `type=publication&subtype=preprint`，仅取预印本；没有搜索 Zenodo 的期刊文章、会议论文、学位论文、数据集或软件等其他资源。

## 附录 A：PubMed 官方 Search field tags 全部 51 项

保留官方表的原始标签写法。少数行本身不列短标签，不能擅自为它们编造缩写。

""")

field_start = pubmed_text.index("Search field tags\nAffiliation")
field_end = pubmed_text.index("Proximity searching", field_start)
pubmed_fields = [x.strip().replace("\u00a0", " ") for x in pubmed_text[field_start:field_end].splitlines()[1:] if x.strip()]
assert len(pubmed_fields) == 51
parts.append(table(["序号", "官方字段／标签"], list(enumerate(pubmed_fields, 1))))
parts.append("""
## 附录 B：Europe PMC 官方字段目录全部 143 项

以下为 `/fields?format=json` 本轮返回的完整原值。包括业务字段、全文分段、检索辅助字段；字段存在不保证每条记录都有对应数据，也不表示每个字段都适合产品筛选。

""")
epmc_fields = [x["term"] for x in load("epmc_fields")["data"]["searchTermList"]["searchTerms"]]
assert len(epmc_fields) == 143 and len(set(epmc_fields)) == 143
parts.append("```text\n" + "\n".join(", ".join(epmc_fields[i:i + 5]) for i in range(0, len(epmc_fields), 5)) + "\n```\n")
parts.append("""
## 附录 C：官方证据与尚未核实项

原始文档正文／词表快照保存在 [api-capabilities-audit](api-capabilities-audit/)。其中 HTTP 200 不一定代表读到了文档，例如验证码与 JS 空壳页已排除，下面按有效正文说明，不按状态码凑成功数量。

""")
evidence = [
    ("OpenAlex", "openalex_endpoints", "有效：完整端点索引"),
    ("OpenAlex", "openalex_types", "有效：25 项 works 类型"),
    ("OpenAlex", "openalex_source_types", "有效：6 项来源类型及 metadata 例外说明"),
    ("Crossref", "crossref_readme", "有效：官方 REST README"),
    ("Crossref", "crossref_types", "有效：30 项类型 JSON"),
    ("arXiv", "arxiv", "有效：完整 API 手册"),
    ("Europe PMC", "epmc_fields", "有效：143 个字段原值"),
    ("Europe PMC", "epmc_tools", "有效：官方组织工具仓库 README，提及文章／资助／标注 API"),
    ("Europe PMC", "epmc_doc", "未取得正文：REST 官网文档 403"),
    ("Europe PMC", "epmc_help", "未取得正文：Help 403"),
    ("PubMed", "pubmed", "有效：Help，82 项类型与 51 项字段"),
    ("PubMed", "pubmed_eutils", "非有效手册：验证码页"),
    ("DBLP", "dblp_blog_updates", "有效：作者书目与单篇导出 API"),
    ("DBLP", "dblp_blog_sparql", "有效：SPARQL API 官方说明"),
    ("DBLP", "dblp_api_faq", "非有效文档：反爬页；简单搜索参数／类型标签未核实"),
    ("DBLP", "dblp_venue_api", "非有效业务响应：反爬页"),
    ("DBLP", "dblp_author_api", "未取得业务响应：超时"),
    ("DOAJ", "doaj", "有效：API v4 搜索使用说明"),
    ("DOAJ", "doaj_author_query", "有效：官方 API 作者字段查询小样本，pageSize=1"),
    ("OSF", "osf_spec", "有效：完整 API 规范；从规范提取顶层集合和过滤字段"),
    ("PsyArXiv", "osf_psyarxiv", "有效：官方 provider 记录"),
    ("SocArXiv", "osf_socarxiv", "有效：官方 provider 记录"),
    ("SocArXiv", "socarxiv_faq", "有效：3 个稿件阶段"),
    ("HAL", "hal", "有效：Search API 说明"),
    ("HAL", "hal_ref", "有效：11 个参考目录"),
    ("HAL", "hal_types", "有效：31 顶层类型及完整子类关系"),
    ("HAL", "hal_fields", "有效：完整字段模型"),
    ("Zenodo", "zenodo", "有效：开发文档；含旧版类型与资源搜索方向"),
    ("Zenodo", "zenodo_types", "有效：当前完整 43 项资源类型词表，无下一页"),
]
parts.append(table(["平台", "本地证据", "核查结论"], [(a, f"[{b}.json](api-capabilities-audit/{b}.json)", c) for a, b, c in evidence]))
# 索引只标记实际采用的证据；失败页面仍保留原因，不混算为成功文档。
(ROOT / "source-index.json").write_text(json.dumps([
    {"platform": a, "file": f"{b}.json", "url": load(b)["url"],
     "http_status": load(b).get("status"), "assessment": c}
    for a, b, c in evidence
], ensure_ascii=False, indent=2), encoding="utf-8")
parts.append("""
DBLP DTD 的已保存官方原文单独见 [api-type-audit/additional-references.json](api-type-audit/additional-references.json)。本轮没有把搜索引擎摘要、HTTP 200 验证码页或失败请求当作官方完整清单依据。

## 附录 D：旧项目调用范围的代码依据

| 内容 | 文件 |
| --- | --- |
| 旧项目平台注册关系 | [papers.py](D:/项目/paper-fetcher/backend/app/api/routes/papers.py) |
| Crossref 固定期刊文章条件 | [crossref.py](D:/项目/paper-fetcher/backend/app/sources/crossref.py) |
| OSF 与 provider 入口 | [osf.py](D:/项目/paper-fetcher/backend/app/sources/osf.py) |
| HAL 固定 UNDEFINED | [hal.py](D:/项目/paper-fetcher/backend/app/sources/hal.py) |
| Zenodo 固定预印本 | [zenodo.py](D:/项目/paper-fetcher/backend/app/sources/zenodo.py) |

本报告补充 [论文 API 字段核查](论文API字段核查.md) 和 [论文 API 类型核查](论文API类型核查.md)：前两份主要记录此前字段／样本核查，本报告记录官方声明范围。若官方文档、当前 API 和旧适配器有差异，按本报告的证据说明逐项处理，不把三者混为一谈。
""")

REPORT.write_text("\n".join(parts), encoding="utf-8")

# 保存机器可读计数，校验正文完整枚举而非只摘选常见类型。
counts_path = ROOT / "verified-counts.json"
counts_path.write_text(json.dumps({
    "checked_date": "2026-11-05", "report_platform_entries": 12, "underlying_search_apis": 10,
    "openalex_work_types": list(openalex_types), "crossref_types": [x["id"] for x in crossref],
    "pubmed_publication_types": pubmed_types, "pubmed_search_field_tags": pubmed_fields,
    "hal_top_level": [x["str"][0] for x in hal], "hal_parent_child_pairs": hal_children,
    "zenodo_resource_type_ids": [x["id"] for x in zenodo_hits],
    "zenodo_top_level_counts": dict(counts), "europepmc_field_terms": epmc_fields,
    "osf_top_level_get_collections": osf_root_gets,
}, ensure_ascii=False, indent=2), encoding="utf-8")
print(f"Generated: {REPORT}; {len(REPORT.read_text(encoding='utf-8').splitlines())} lines")
