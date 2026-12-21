# 旧项目各平台 API 检索能力清单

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

| 平台       | 论文检索 API                                                                                                                                 | 期刊目录 API                                                                                                            | 会议目录 API                                                                                                                     | 作者／用户目录 API                                                                                                 |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| OpenAlex   | [`/works?search={关键词}`](https://api.openalex.org/works?search={keyword})                                                                  | [`/sources?search={期刊名}&filter=type:journal`](https://api.openalex.org/sources?search={journal}&filter=type:journal) | [`/sources?search={会议名}&filter=type:conference`](https://api.openalex.org/sources?search={conference}&filter=type:conference) | [`/authors?search={作者名}`](https://api.openalex.org/authors?search={author})                                     |
| Crossref   | [`/works?query.bibliographic={关键词}`](https://api.crossref.org/works?query.bibliographic={keyword})                                        | [`/journals?query={期刊名}`](https://api.crossref.org/journals?query={journal})                                         | 没有                                                                                                                             | 没有                                                                                                               |
| arXiv      | [`/api/query?search_query=all:{关键词}`](https://export.arxiv.org/api/query?search_query=all:{keyword})                                      | 没有                                                                                                                    | 没有                                                                                                                             | 没有                                                                                                               |
| Europe PMC | [`/rest/search?query={关键词}&format=json`](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query={keyword}&format=json)             | 未核实                                                                                                                  | 未核实                                                                                                                           | 未核实                                                                                                             |
| PubMed     | [`/entrez/eutils/esearch.fcgi?db=pubmed&term={关键词}`](https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term={keyword}) | 没有                                                                                                                    | 没有                                                                                                                             | 没有                                                                                                               |
| DBLP       | [`/search/publ/api?q={关键词}&format=json`](https://dblp.org/search/publ/api?q={keyword}&format=json)                                        | [`/search/venue/api?q={期刊名}&format=json`](https://dblp.org/search/venue/api?q={journal}&format=json)（未核实）       | [`/search/venue/api?q={会议名}&format=json`](https://dblp.org/search/venue/api?q={conference}&format=json)（未核实）             | [`/search/author/api?q={作者名}&format=json`](https://dblp.org/search/author/api?q={author}&format=json)（未核实） |
| DOAJ       | [`/api/search/articles/{关键词}`](https://doaj.org/api/search/articles/{keyword})                                                            | [`/api/search/journals/{期刊名}`](https://doaj.org/api/search/journals/{journal})                                       | 没有                                                                                                                             | 没有                                                                                                               |
| OSF        | [`/v2/preprints/`](https://api.osf.io/v2/preprints/)                                                                                         | 没有                                                                                                                    | 没有                                                                                                                             | [`/v2/users/?filter[full_name]={姓名}`](https://api.osf.io/v2/users/?filter%5Bfull_name%5D={name})                 |
| PsyArXiv   | [`/v2/providers/preprints/psyarxiv/preprints/`](https://api.osf.io/v2/providers/preprints/psyarxiv/preprints/)                               | 没有                                                                                                                    | 没有                                                                                                                             | 没有                                                                                                               |
| SocArXiv   | [`/v2/providers/preprints/socarxiv/preprints/`](https://api.osf.io/v2/providers/preprints/socarxiv/preprints/)                               | 没有                                                                                                                    | 没有                                                                                                                             | 没有                                                                                                               |
| HAL        | [`/search/?q={关键词}&wt=json`](https://api.archives-ouvertes.fr/search/?q={keyword}&wt=json)                                                | [`/ref/journal/?q={期刊名}&wt=json`](https://api.archives-ouvertes.fr/ref/journal/?q={journal}&wt=json)                 | 没有                                                                                                                             | [`/ref/author/?q={作者名}&wt=json`](https://api.archives-ouvertes.fr/ref/author/?q={author}&wt=json)               |
| Zenodo     | [`/api/records?q={关键词}`](https://zenodo.org/api/records?q={keyword})                                                                      | 没有                                                                                                                    | 没有                                                                                                                             | 没有                                                                                                               |

OSF 三个 preprints 入口在旧实现中追加 `filter[title]={关键词}`；官方规范没有明确列出该过滤字段，文档／实现差异见 OSF 一节。PubMed 的 ESearch 返回文献 ID，详情使用 ESummary／EFetch；NLM Catalog 是另一个数据库。OSF 的 users 返回 OSF 用户。

### 1.2 按期刊、会议、作者查论文

本表所有接口都返回论文记录或文献 ID，不返回期刊、会议、作者档案。数据库 ID、ISSN 等占位符可由来源目录或已有记录取得。

| 平台       | 按期刊查论文 API                                                                                                                                         | 按会议查论文 API                                                                                                                                                                | 按作者查论文 API                                                                                                                                        |
| ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OpenAlex   | [`/works?filter=locations.source.id:{期刊ID}`](https://api.openalex.org/works?filter=locations.source.id:{journal_id})                                   | [`/works?filter=locations.source.id:{会议来源ID}`](https://api.openalex.org/works?filter=locations.source.id:{conference_id})                                                   | [`/works?filter=authorships.author.id:{作者ID}`](https://api.openalex.org/works?filter=authorships.author.id:{author_id})                               |
| Crossref   | [`/journals/{ISSN}/works`](https://api.crossref.org/journals/{issn}/works)                                                                               | [`/works?query.container-title={会议录名}&filter=type:proceedings-article`](https://api.crossref.org/works?query.container-title={proceedings}&filter=type:proceedings-article) | [`/works?query.author={作者名}`](https://api.crossref.org/works?query.author={author})                                                                  |
| arXiv      | [`/api/query?search_query=jr:{期刊引用}`](https://export.arxiv.org/api/query?search_query=jr:{journal_reference})                                        | 没有                                                                                                                                                                            | [`/api/query?search_query=au:{作者名}`](https://export.arxiv.org/api/query?search_query=au:{author})                                                    |
| Europe PMC | [`/rest/search?query=JOURNAL:"{期刊名}"&format=json`](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=JOURNAL:%22{journal}%22&format=json) | 没有                                                                                                                                                                            | [`/rest/search?query=AUTH:"{作者名}"&format=json`](https://www.ebi.ac.uk/europepmc/webservices/rest/search?query=AUTH:%22{author}%22&format=json)       |
| PubMed     | [`/entrez/eutils/esearch.fcgi?db=pubmed&term={期刊名}[ta]`](https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term={journal}%5Bta%5D) | 没有                                                                                                                                                                            | [`/entrez/eutils/esearch.fcgi?db=pubmed&term={作者名}[au]`](https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&term={author}%5Bau%5D) |
| DBLP       | 未核实                                                                                                                                                   | 未核实                                                                                                                                                                          | [`/pid/{作者PID}.xml`](https://dblp.org/pid/{author_pid}.xml)                                                                                           |
| DOAJ       | [`/api/search/articles/issn:{ISSN}`](https://doaj.org/api/search/articles/issn:{issn})                                                                   | 没有                                                                                                                                                                            | [`/api/search/articles/bibjson.author.name:"{作者名}"`](https://doaj.org/api/search/articles/bibjson.author.name:%22{author}%22)                        |
| OSF        | 没有                                                                                                                                                     | 没有                                                                                                                                                                            | 没有                                                                                                                                                    |
| PsyArXiv   | 没有                                                                                                                                                     | 没有                                                                                                                                                                            | 没有                                                                                                                                                    |
| SocArXiv   | 没有                                                                                                                                                     | 没有                                                                                                                                                                            | 没有                                                                                                                                                    |
| HAL        | [`/search/?q=journalTitle_t:"{期刊名}"&wt=json`](https://api.archives-ouvertes.fr/search/?q=journalTitle_t:%22{journal}%22&wt=json)                      | [`/search/?q=conferenceTitle_t:"{会议名}"&wt=json`](https://api.archives-ouvertes.fr/search/?q=conferenceTitle_t:%22{conference}%22&wt=json)                                    | [`/search/?q=authFullName_t:"{作者名}"&wt=json`](https://api.archives-ouvertes.fr/search/?q=authFullName_t:%22{author}%22&wt=json)                      |
| Zenodo     | 未核实                                                                                                                                                   | 未核实                                                                                                                                                                          | 未核实                                                                                                                                                  |

12 个入口对应的 **10 套底层检索 API**：OpenAlex、Crossref、arXiv、Europe PMC、PubMed、DBLP、DOAJ、OSF、HAL、Zenodo。PsyArXiv、SocArXiv 共用 OSF；统一搜索时可由 OSF 接口覆盖，不需要按平台增加筛选项。

## 2. OpenAlex

官方来源：[API 首页](https://help.openalex.org/api/)、[端点完整目录](https://help.openalex.org/api/endpoints/)、[Work types](https://help.openalex.org/data/work-types/)、[Source types](https://help.openalex.org/data/source-types/)。

### 2.1 检索对象与辅助端点

核心实体 **7 类**：

| 对象         | 端点            | 意义                   |
| ------------ | --------------- | ---------------------- |
| Works        | `/works`        | 论文及其他学术作品     |
| Authors      | `/authors`      | 独立作者记录           |
| Sources      | `/sources`      | 期刊、会议、仓储等来源 |
| Institutions | `/institutions` | 大学、企业等机构       |
| Publishers   | `/publishers`   | 出版机构               |
| Funders      | `/funders`      | 资助机构               |
| Awards       | `/awards`       | 具体资助／项目记录     |

官方端点索引还列出以下分组，逐项保留，**不把它们全部算成论文搜索库**：

| 官方分组        | 数量 | 完整端点清单                                                                                                                              |
| --------------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Component       | 2    | `/locations`、`/raw-affiliation-strings`                                                                                                  |
| Aboutness       | 8    | `/topics`、`/subfields`、`/fields`、`/domains`、`/keywords`、`/sdgs`、`/study-designs`、`/concepts`（已弃用）                             |
| Vocabulary      | 9    | `/work-types`、`/source-types`、`/institution-types`、`/countries`、`/continents`、`/languages`、`/licenses`、`/indexes`、`/source-lists` |
| Special-purpose | 5    | `/autocomplete/{entity}`、`/text`、`/collections`、`/curations`、`/saved-searches`                                                        |

例如 `/text` 为文本标注主题，`/curations` 为纠正数据，不能理解成两个新增文献类型。各端点是否支持自由文本、过滤、聚合或写入，以对应端点文档为准；有列表端点不代表拥有完全相同的搜索参数。

### 2.2 官方 works 类型：25 类

| 官方 type                 | 中文含义                 |
| ------------------------- | ------------------------ |
| `article`                 | 研究文章，通常发表于期刊 |
| `book`                    | 图书／专著               |
| `book-chapter`            | 图书章节                 |
| `book-review`             | 书评                     |
| `conference-abstract`     | 会议摘要                 |
| `conference-paper`        | 完整会议论文             |
| `data-paper`              | 数据论文                 |
| `dataset`                 | 数据集                   |
| `dissertation`            | 学位论文                 |
| `editorial`               | 社论／评论性文章         |
| `erratum`                 | 勘误                     |
| `letter`                  | 读者来信／回应           |
| `libguides`               | 图书馆研究指南           |
| `other`                   | 其他作品                 |
| `paratext`                | 出版包装、目录等副文本   |
| `peer-review`             | 同行评审记录             |
| `preprint`                | 预印本                   |
| `reference-entry`         | 工具书／参考条目         |
| `report`                  | 报告                     |
| `retraction`              | 撤稿通知                 |
| `review`                  | 综述文章                 |
| `software`                | 软件                     |
| `software-paper`          | 软件论文                 |
| `standard`                | 标准                     |
| `supplementary-materials` | 补充材料                 |

官方说明新增加的 `book-review`、`conference-abstract`、`conference-paper`、`data-paper`、`software-paper` 覆盖仍可能很低或为零。因此“类型已定义”不能理解成该类数据已经完整。

来源目录 `sources` 的受控类型为 **6 类**：`journal`（期刊）、`repository`（仓储）、`ebook platform`（电子图书平台）、`book series`（图书丛书）、`conference`（会议来源）、`other`（其他）。官方还提示部分记录会出现 `type: metadata`，但它**不在上述 6 项注册词表内**。

### 2.3 对项目的意义

能分别搜索论文、作者、期刊／会议来源；找作者后可以用作者 ID 查其作品，找来源后可以按来源 ID 筛作品。旧项目只用了 works 搜索，没有实现上述其他目录搜索。

## 3. Crossref

官方来源：[REST API 官方仓库](https://github.com/CrossRef/rest-api-doc)、[官方 README 原文](https://raw.githubusercontent.com/CrossRef/rest-api-doc/master/README.md)、[实时类型目录](https://api.crossref.org/types)。

### 3.1 检索对象

README 的 Resource components 明列 **6 个主组件**：

| 对象     | 端点                 | 能查询什么                                                |
| -------- | -------------------- | --------------------------------------------------------- |
| Works    | `/works`             | DOI 作品元数据                                            |
| Funders  | `/funders`           | 资助机构                                                  |
| Members  | `/members`           | Crossref 注册会员／元数据提交机构，不能简单等同所有出版社 |
| Prefixes | `/prefixes/{prefix}` | DOI 前缀及其关联信息；支持按前缀取 works                  |
| Types    | `/types`             | 作品类型词表；按某类型取 works                            |
| Journals | `/journals`          | 期刊目录及期刊元数据；可按 ISSN 取 works                  |

端点表另外列 `/licenses` 许可证清单。它是辅助资源，不是第七个论文库。

按范围查作品的官方组合还包括：`/funders/{id}/works`、`/types/{id}/works`、`/prefixes/{prefix}/works`、`/members/{id}/works`、`/journals/{issn}/works`。

### 3.2 字段查询：8 个

| 参数                    | 搜索什么                                         |
| ----------------------- | ------------------------------------------------ |
| `query.container-title` | 载体名称，例如期刊名、会议录名称；结果仍是 works |
| `query.author`          | 作者姓名                                         |
| `query.editor`          | 编辑姓名                                         |
| `query.chair`           | 主席姓名                                         |
| `query.translator`      | 译者姓名                                         |
| `query.contributor`     | 作者、编辑、主席、译者的综合姓名字段             |
| `query.bibliographic`   | 综合书目信息，包含标题、作者、ISSN、出版年份     |
| `query.affiliation`     | 贡献者所属机构                                   |

另有通用 `query`。`query.title` 已弃用，应使用 `query.bibliographic`。没有在该 API 目录中列出独立 `/authors` 或 `/conferences` 搜索集合。

### 3.3 官方 types：30 类

| 官方 id               | 官方 label          | 中文含义                   |
| --------------------- | ------------------- | -------------------------- |
| `book-section`        | Book Section        | 图书节段                   |
| `monograph`           | Monograph           | 专著                       |
| `report-component`    | Report Component    | 报告组成部分               |
| `report`              | Report              | 报告                       |
| `peer-review`         | Peer Review         | 同行评审记录               |
| `book-track`          | Book Track          | 图书音轨／分轨内容         |
| `journal-article`     | Journal Article     | 期刊文章                   |
| `book-part`           | Part                | 图书部分                   |
| `other`               | Other               | 其他                       |
| `book`                | Book                | 图书                       |
| `journal-volume`      | Journal Volume      | 期刊卷                     |
| `book-set`            | Book Set            | 图书套装                   |
| `reference-entry`     | Reference Entry     | 参考条目                   |
| `proceedings-article` | Proceedings Article | 会议录文章                 |
| `journal`             | Journal             | 期刊整体                   |
| `component`           | Component           | 附属组件                   |
| `book-chapter`        | Book Chapter        | 图书章节                   |
| `proceedings-series`  | Proceedings Series  | 会议录系列                 |
| `report-series`       | Report Series       | 报告系列                   |
| `proceedings`         | Proceedings         | 会议录整体                 |
| `database`            | Database            | 数据库                     |
| `standard`            | Standard            | 标准                       |
| `reference-book`      | Reference Book      | 参考工具书                 |
| `posted-content`      | Posted Content      | 发布稿件，预印本是其中一种 |
| `journal-issue`       | Journal Issue       | 期刊期次                   |
| `dissertation`        | Dissertation        | 学位论文                   |
| `grant`               | Grant               | 资助记录                   |
| `dataset`             | Dataset             | 数据集                     |
| `book-series`         | Book Series         | 图书丛书                   |
| `edited-book`         | Edited Book         | 编著图书                   |

`posted-content` 不能全部直接标为预印本，要继续判断 subtype。`journal`、`journal-volume`、`journal-issue`、`proceedings` 代表载体或整卷，不应当成一篇普通论文。

**旧项目限制**：请求固定 `filter=type:journal-article`。代码中的 `supported_types` 虽还列出 `proceedings-article`、`posted-content`，但该白名单不会撤销请求本身的期刊限定。因此旧项目当前没有实际把 Crossref 的全部 30 类纳入搜索。

## 4. arXiv

官方来源：[API User's Manual](https://info.arxiv.org/help/api/user-manual.html)。

主要检索对象为 **1 个集合：arXiv 托管的稿件记录**，入口 `/api/query`。作者、期刊、分类是查稿件的条件，不是独立作者／期刊数据库端点。

官方 Query Construction 表列 **9 个查询前缀**：

| 前缀  | 含义                                           |
| ----- | ---------------------------------------------- |
| `ti`  | 标题                                           |
| `au`  | 作者                                           |
| `abs` | 摘要                                           |
| `co`  | 备注                                           |
| `jr`  | journal reference，正式发表引用字符串          |
| `cat` | arXiv 学科分类                                 |
| `rn`  | 报告号                                         |
| `id`  | arXiv 标识；批量／指定 ID 查询还可用 `id_list` |
| `all` | 上述字段的综合查询                             |

另有 `submittedDate` 日期范围语法，支持 AND、OR、ANDNOT，排序为 `relevance`、`lastUpdatedDate`、`submittedDate`。

**类型边界**：没有在此手册中给出“期刊论文／会议论文／预印本”这样的互斥类型词表。arXiv 稿件可能已经正式发表并带 `journal_ref`、DOI；仅凭 API 来自 arXiv 不能断言没有正式发表版本，也不能凭 `jr` 字段把 arXiv 变成覆盖所有期刊的期刊数据库。

旧项目：检索该稿件集合，没有独立作者档案或来源目录搜索。

## 5. Europe PMC

官方来源：[REST 文档入口](https://europepmc.org/RestfulWebService)、[搜索帮助](https://europepmc.org/Help)、[已成功读取的官方检索字段目录](https://www.ebi.ac.uk/europepmc/webservices/rest/fields?format=json)、[官方组织 epmc-tools](https://github.com/EuropePMC/epmc-tools)。

### 5.1 已确认与未核实的范围

旧项目调用 REST `/search`，返回文献记录，可用作者、期刊、出版者、文献类型、日期、标识符等条件搜索。官方字段目录存在 `PUB_TYPE`，但它没有同时给出该字段所有允许的类型值。**不能把下述字段数写成文献类型数，也不能把 Europe PMC 的类型清单直接照抄成 PubMed 的 82 类。**

官方工具仓库还明确提及文章、资助与标注 API，以及 OAI-PMH 元数据采集；这些是不同服务。由于主 REST 文档和帮助页本轮返回 403，本报告不声称已穷尽整个 Europe PMC 所有服务、文献类型及参数。已确认的字段如下；完整原值在附录 B。

| 检索方向       | 官方字段                                                                                      |
| -------------- | --------------------------------------------------------------------------------------------- |
| 标题／摘要     | `TITLE`、`ABSTRACT`、`TITLE_ABS`                                                              |
| 作者           | `AUTH`、`AUTHORID`、`AUTHORID_TYPE`、`AUTH_FIRST`、`AUTH_LAST`、`AUTH_COLLECTIVE_LIST`        |
| 期刊／出版来源 | `JOURNAL`、`ISSN`、`ESSN`、`PUBLISHER`、`PARENT_TITLE`、`SERIES_NAME`                         |
| 类型／来源     | `PUB_TYPE`、`SRC`                                                                             |
| 精确标识       | `DOI`、`EXT_ID`、`PMCID`、`ISBN`                                                              |
| 日期           | `FIRST_PDATE`、`E_PDATE`、`P_PDATE`、`PUB_YEAR`、`FIRST_IDATE`、`UPDATE_DATE`                 |
| 访问和资源情况 | `OPEN_ACCESS`、`HAS_PDF`、`HAS_ABSTRACT`、`HAS_PREPRINT`、`HAS_PUBLISHED_VERSION`、`HAS_DATA` |
| 机构／资助     | `AFF`、`ORG_ID`、`GRANT_ID`、`GRANT_AGENCY`、`GRANT_AGENCY_ID`                                |
| 引用关系       | `CITED`、`CITES`、`REFFED_BY`                                                                 |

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

| 序号 | 官方 Publication Type                                    | 中文含义                 |
| ---- | -------------------------------------------------------- | ------------------------ |
| 1    | Adaptive Clinical Trial                                  | 适应性临床试验           |
| 2    | Address                                                  | 致辞／演说               |
| 3    | Autobiography \*                                         | 自传                     |
| 4    | Bibliography \*                                          | 书目                     |
| 5    | Biography                                                | 传记                     |
| 6    | Case Reports                                             | 病例报告                 |
| 7    | Clinical Conference \*                                   | 临床研讨会               |
| 8    | Clinical Study                                           | 临床研究                 |
| 9    | Clinical Trial                                           | 临床试验                 |
| 10   | Clinical Trial, Phase I                                  | Ⅰ期临床试验              |
| 11   | Clinical Trial, Phase II                                 | Ⅱ期临床试验              |
| 12   | Clinical Trial, Phase III                                | Ⅲ期临床试验              |
| 13   | Clinical Trial, Phase IV                                 | Ⅳ期临床试验              |
| 14   | Clinical Trial Protocol                                  | 临床试验方案             |
| 15   | Clinical Trial, Veterinary                               | 兽医临床试验             |
| 16   | Collected Work                                           | 汇编作品                 |
| 17   | Comment                                                  | 评论                     |
| 18   | Comparative Study                                        | 比较研究                 |
| 19   | Conference Proceedings                                   | 会议录                   |
| 20   | Consensus Statement                                      | 共识声明                 |
| 21   | Consensus Development Conference, NIH \*                 | NIH 共识发展会议         |
| 22   | Controlled Clinical Trial                                | 对照临床试验             |
| 23   | Corrected and Republished Article                        | 更正后重新发表的文章     |
| 24   | Dataset                                                  | 数据集                   |
| 25   | Dictionary \*                                            | 词典                     |
| 26   | Directory \*                                             | 名录                     |
| 27   | Duplicate Publication                                    | 重复发表                 |
| 28   | Editorial                                                | 社论                     |
| 29   | Electronic Supplementary Materials                       | 电子补充材料             |
| 30   | English Abstract                                         | 英文摘要                 |
| 31   | Equivalence Trial                                        | 等效性试验               |
| 32   | Evaluation Study                                         | 评价研究                 |
| 33   | Evidence Synthesis                                       | 证据综合                 |
| 34   | Expression of Concern                                    | 关注声明                 |
| 35   | Festschrift                                              | 纪念文集                 |
| 36   | Government Publication \*                                | 政府出版物               |
| 37   | Guideline                                                | 指南                     |
| 38   | Historical Article                                       | 历史文章                 |
| 39   | Interactive Tutorial \*                                  | 交互教程                 |
| 40   | Interview                                                | 访谈                     |
| 41   | Introductory Journal Article                             | 导言性期刊文章           |
| 42   | Journal Article                                          | 期刊文章                 |
| 43   | Lecture                                                  | 讲座                     |
| 44   | Legal Case \*                                            | 法律案例                 |
| 45   | Legislation \*                                           | 法规                     |
| 46   | Letter                                                   | 来信                     |
| 47   | Meta-Analysis                                            | Meta 分析                |
| 48   | Multicenter Study                                        | 多中心研究               |
| 49   | Network Meta-Analysis                                    | 网络 Meta 分析           |
| 50   | News                                                     | 新闻                     |
| 51   | Newspaper Article \*                                     | 报纸文章                 |
| 52   | Observational Study                                      | 观察性研究               |
| 53   | Observational Study, Veterinary                          | 兽医观察性研究           |
| 54   | Overall \*                                               | 总体概述                 |
| 55   | Patient Education Handout                                | 患者教育材料             |
| 56   | Periodical Index \*                                      | 期刊索引                 |
| 57   | Personal Narrative                                       | 个人叙述                 |
| 58   | Portrait \*                                              | 肖像                     |
| 59   | Practice Guideline                                       | 实践指南                 |
| 60   | Pragmatic Clinical Trial                                 | 实用性临床试验           |
| 61   | Preprint                                                 | 预印本                   |
| 62   | Published Erratum                                        | 已发表勘误               |
| 63   | Randomized Controlled Trial                              | 随机对照试验             |
| 64   | Randomized Controlled Trial, Veterinary                  | 兽医随机对照试验         |
| 65   | Research Support, American Recovery and Reinvestment Act | 美国复苏与再投资法资助   |
| 66   | Research Support, N.I.H., Extramural                     | NIH 外部资助             |
| 67   | Research Support, N.I.H., Intramural                     | NIH 内部资助             |
| 68   | Research Support, Non-U.S. Gov't                         | 非美国政府资助           |
| 69   | Research Support, U.S. Gov't, Non-P.H.S.                 | 美国政府非公共卫生署资助 |
| 70   | Research Support, U.S. Gov't, P.H.S.                     | 美国政府公共卫生署资助   |
| 71   | Retracted Publication                                    | 被撤稿文献               |
| 72   | Retraction Notice                                        | 撤稿通知                 |
| 73   | Review                                                   | 综述                     |
| 74   | Scientific Integrity Review \*                           | 科研诚信审查             |
| 75   | Scoping Review                                           | 范围综述                 |
| 76   | Seminal Article \*                                       | 奠基性文章               |
| 77   | Systematic Review                                        | 系统综述                 |
| 78   | Technical Report \*                                      | 技术报告                 |
| 79   | Twin Study                                               | 双生子研究               |
| 80   | Validation Study                                         | 验证研究                 |
| 81   | Video-Audio Media                                        | 视听媒体                 |
| 82   | Webcast                                                  | 网络播报                 |

## 7. DBLP

官方来源：[搜索 API FAQ](https://dblp.org/faq/13501473.html)、[XML DTD](https://dblp.org/xml/dblp.dtd)、[作者与单篇元数据 API 官方说明](https://blog.dblp.org/2020/08/18/new-dblp-url-scheme-and-api-changes/)、[SPARQL API 官方说明](https://blog.dblp.org/2024/09/09/introducing-our-public-sparql-query-service/)。

### 7.1 检索对象与本轮核实情况

| 接口／服务                        | 对象                        | 本轮证据边界                                                                       |
| --------------------------------- | --------------------------- | ---------------------------------------------------------------------------------- |
| `/search/publ/api`                | 文献搜索                    | 旧项目使用此接口；本轮搜索 FAQ 未能读到有效正文                                    |
| `/search/author/api`              | 作者搜索入口                | 路径已识别，本轮请求超时；当前完整参数未核实                                       |
| `/search/venue/api`               | 期刊／会议等 venue 搜索入口 | 路径已识别，本轮收到反爬页；当前完整参数未核实                                     |
| `/pid/{person-PID}.{format}`      | 某位作者的书目              | 官方博客已确认，可导出 XML、RSS、BibTeX、RIS；这是指定作者书目获取，不是关键词搜索 |
| `/rec/{publication-key}.{format}` | 单篇元数据                  | 官方博客已确认，支持 XML、BibTeX 等格式                                            |
| `https://sparql.dblp.org/sparql`  | 知识图谱关系查询            | 官方确认，可查询文献、作者及关系，并结合开放引用；旧项目未使用                     |

不能将以上 6 行写成“6 类论文”。本轮对搜索 FAQ／搜索端点存在访问限制，因此不声称已完整核实简单搜索 API 的类型标签和参数。

### 7.2 官方 DTD 的完整根记录：10 类，其中 9 类不是 person

本轮 DTD 请求 HTTP 200，但通用 HTML 提取器未保留 DTD 声明；下列结构依据项目此前保存的同一官方 DTD 原文核对。完整原文保存在 [此前证据](api-type-audit/additional-references.json)。它是 **XML 数据模型**，不直接等同 JSON 搜索结果中的 `type` 展示标签。

| DTD 元素        | 中文含义               | 说明                                           |
| --------------- | ---------------------- | ---------------------------------------------- |
| `article`       | 期刊文章               | 文献记录                                       |
| `inproceedings` | 会议／研讨会论文       | 单篇                                           |
| `proceedings`   | 会议录                 | 整体或编纂记录                                 |
| `book`          | 图书                   | 文献记录                                       |
| `incollection`  | 图书／文集中章节       | 单篇章节                                       |
| `phdthesis`     | 博士论文               | 学位论文                                       |
| `mastersthesis` | 硕士论文               | 学位论文                                       |
| `www`           | 非正式／其他网络出版物 | 具体解释需结合记录元数据；不等同所有互联网网页 |
| `data`          | 数据及研究产物记录     | 不应自动当普通论文                             |
| `person`        | 人物／作者记录         | 与上面 9 类分开计数                            |

DBLP 以计算机领域书目为主，不是覆盖所有领域会议的目录。旧项目只使用文献搜索，没有接入作者档案搜索、venue 目录或 SPARQL。

## 8. DOAJ

官方来源：[API v4 文档与 Search API 使用说明](https://doaj.org/api/v4/docs)。

公开关键词搜索有 **2 个集合**：

| 集合     | 典型端点                              | 搜索内容                         |
| -------- | ------------------------------------- | -------------------------------- |
| Journals | `/api/search/journals/{search_query}` | DOAJ 收录的开放获取期刊目录      |
| Articles | `/api/search/articles/{search_query}` | 已提交并收录的 OA 期刊文章元数据 |

作者可作为文章 BibJSON 元数据字段检索，形式为 `bibjson.author.name:...`，结果仍是文章；没有独立 author 搜索集合。本轮用官方 articles API 小样本请求 `bibjson.author.name:"Smith"`（`pageSize=1`），已取得有效文章与匹配作者，见 [请求证据](api-capabilities-audit/doaj_author_query.json)。文章也可按期刊 ISSN 检索。原生 API 没有在公开搜索集合中列会议目录或通用预印本库。

官方给出的方便查询的短字段名称全部如下，**并非全部原始字段**：

| 对象 | 数量 | 全部短字段                                      |
| ---- | ---- | ----------------------------------------------- |
| 期刊 | 4    | `title`、`issn`、`publisher`、`license`         |
| 文章 | 5    | `title`、`doi`、`issn`、`publisher`、`abstract` |

其他原始字段可按 BibJSON 点路径查询；精确匹配支持 `.exact`，但不能把 `.exact` 直接附到上述短字段替代名。已知自己出版者账号时另可用 `username` 查自己的公开期刊记录；它不构成公开用户名／作者目录。

官方 API 还有申请、提交、修改、批量处理等功能，它们是数据维护操作，不是新增可搜索论文类别。已读文档没有提供“研究文章／综述／病例”等完整受控文章类型词表，因此不人为填写一个类型总数。

旧项目：只调用 articles，没有使用 journals 目录搜索。

## 9. OSF

官方来源：[Developer Portal](https://developer.osf.io/)、[官方完整 OpenAPI／Swagger 规范](https://developer.osf.io/swagger.json)。官网是 JS 页面，本轮实际读取的是其引用的规范文件。

### 9.1 研究内容与身份对象

| 对象          | 端点（相对 `/v2`） | 能取得什么                                             |
| ------------- | ------------------ | ------------------------------------------------------ |
| Nodes         | `/nodes/`          | OSF 项目及组件；可按标题、描述、标签、贡献者过滤       |
| Preprints     | `/preprints/`      | 各 provider 的预印本记录                               |
| Registrations | `/registrations/`  | 已冻结的注册研究记录；可按标题、描述、标签、贡献者过滤 |
| Users         | `/users/`          | OSF 注册用户，不是所有论文作者的全球消歧档案           |
| Institutions  | `/institutions/`   | 经核实的机构记录                                       |
| Collections   | `/collections/`    | 公开或当前用户相关的合集，权限依规范而定               |
| Resources     | `/resources/`      | 与注册研究关联的资源；不能理解成无条件搜索全站所有文件 |

预印本不应与项目文件、研究注册、数据附件混为同一文献类型。规范没有给 preprints 提供“期刊／会议／预印本”互斥载体表。

### 9.2 规范明确列出的预印本过滤字段：5 个

`id`、`is_published`、`date_created`、`date_modified`、`provider`。

provider 专属 preprints 端点的过滤说明同样列这 5 个。旧代码使用 `filter[title]`；这是旧实现及此前联调观察，**不在本轮读到的这份规范过滤字段表里**。因此不能把“官方明确列出 title”当成事实；实际支持与文档遗漏需进一步对照验证。

其他与项目相关的官方过滤清单：

| 对象                       | 规范明确列出的全部字段                                                                                                                    |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Nodes（12 个）             | `id`、`title`、`category`、`description`、`public`、`tags`、`date_created`、`date_modified`、`root`、`parent`、`preprint`、`contributors` |
| Registrations（11 个）     | `id`、`title`、`category`、`description`、`public`、`tags`、`date_created`、`date_modified`、`root`、`parent`、`contributors`             |
| Users（5 个）              | `id`、`full_name`、`given_name`、`middle_name`、`family_name`                                                                             |
| Institutions（3 个）       | `id`、`name`、`auth_url`                                                                                                                  |
| Preprint providers（3 个） | `id`、`name`、`description`                                                                                                               |
| Taxonomies（3 个）         | `id`、`parents`、`text`                                                                                                                   |

### 9.3 其他目录与管理能力：保留完整顶层清单

为避免漏掉官网列出的其他资源，下表枚举规范中**不含路径参数的全部 25 个 GET 集合**，不计根 `/`。这不是全部嵌套端点数，也不是 25 个匿名可搜索论文库；管理资源可能需要身份与权限。

| 序号 | 相对 `/v2` 路径             | 对象               |
| ---- | --------------------------- | ------------------ |
| 1    | `/addons/`                  | 可用附加服务       |
| 2    | `/citations/styles/`        | 引文格式           |
| 3    | `/licenses/`                | 许可证             |
| 4    | `/actions/`                 | 操作日志           |
| 5    | `/institutions/`            | 机构               |
| 6    | `/schemas/registrations/`   | 研究注册表单模板   |
| 7    | `/schema_responses/`        | 注册表单响应       |
| 8    | `/nodes/`                   | 项目／组件         |
| 9    | `/preprints/`               | 预印本             |
| 10   | `/providers/preprints/`     | 预印本服务提供者   |
| 11   | `/registrations/`           | 注册研究           |
| 12   | `/providers/registrations/` | 研究注册服务提供者 |
| 13   | `/draft_registrations/`     | 注册研究草稿       |
| 14   | `/taxonomies/`              | 分类词表           |
| 15   | `/users/`                   | 用户               |
| 16   | `/collections/`             | 合集               |
| 17   | `/providers/collections/`   | 合集服务提供者     |
| 18   | `/resources/`               | 注册研究关联资源   |
| 19   | `/subjects/`                | 学科主题           |
| 20   | `/subscriptions/`           | 通知订阅           |
| 21   | `/regions/`                 | 存储区域           |
| 22   | `/tokens/`                  | 个人访问 token     |
| 23   | `/applications/`            | 已注册应用         |
| 24   | `/scopes/`                  | OAuth 权限范围     |
| 25   | `/actions/reviews/`         | 审核操作           |

旧项目只用 preprints，没有连接 OSF 项目搜索、注册研究搜索、用户搜索或其他顶层资源。OSF 不应统一称为“只有预印本的平台”。

## 10. PsyArXiv

官方来源：[OSF 官方 PsyArXiv provider 记录](https://api.osf.io/v2/providers/preprints/psyarxiv/)、[OSF API 规范](https://developer.osf.io/swagger.json)。

provider 明确描述为心理科学预印本服务。旧项目使用 `/v2/providers/preprints/psyarxiv/preprints/`，是 OSF preprints 集合的社区范围限定，**不是另一套独立 API**。

按这条接口取得的是稿件记录；可关联贡献者、文件、学科和许可等。没有在 provider 规范中列独立期刊／会议目录，也没有给该 provider 单独列出完整稿件载体类型词表。OSF 的项目、注册、用户功能不能自动全算成 PsyArXiv 独有的搜索类别。

过滤字段与上节 preprints 的官方 5 项相同，`filter[title]` 的文档／实现差异同样适用。

## 11. SocArXiv

官方来源：[SocArXiv 官网](https://socopen.org/)、[官方 FAQ](https://socopen.org/frequently-asked-questions/)、[OSF SocArXiv provider](https://api.osf.io/v2/providers/preprints/socarxiv/)。

官方 FAQ 明列 **3 个稿件阶段**：

| 官方称谓       | 含义                                       |
| -------------- | ------------------------------------------ |
| Working papers | 工作论文，研究仍可能继续修改               |
| Preprints      | 正式发表前公开的稿件                       |
| Post-prints    | 已完成发表后的稿件版本；能否上传取决于许可 |

它们是服务接受的稿件阶段，**不是已确认 API 提供 3 个可独立过滤的类型代码**。FAQ 还说明数据和代码可通过关联 OSF project 提供，这不表示 provider preprints 搜索直接返回全站数据集。

旧项目使用 `/v2/providers/preprints/socarxiv/preprints/`，同样共享 OSF。没有在该 provider 文档中列独立期刊、会议、作者档案搜索；预印本过滤能力及 title 文档差异见 OSF 一节。

## 12. HAL

官方来源：[Search API](https://api.archives-ouvertes.fr/docs/search)、[参考目录完整索引](https://api.archives-ouvertes.fr/docs/ref)、[完整字段模型](https://api.archives-ouvertes.fr/docs/search/?schema=fields#fields)、[官方实时 doctype](https://api.archives-ouvertes.fr/ref/doctype/?wt=json&rows=100)。

### 12.1 文献搜索与独立参考目录

文献搜索主接口为 `/search/`。能按标题、摘要、作者、期刊、会议名、学科、DOI、年份、文献类型查询。例如 `authFullName_t`、`journalTitle_t`、`conferenceTitle_t`、`docType_s`；这些是字段示例，完整字段与是否可索引以官方字段模型为准。

独立参考目录官方列 **11 个**：

| 目录            | 路径                      | 对象              |
| --------------- | ------------------------- | ----------------- |
| anrproject      | `/ref/anrproject`         | 法国 ANR 资助项目 |
| author          | `/ref/author`             | 作者              |
| authorstructure | `/search/authorstructure` | 作者与机构的关联  |
| europeanproject | `/ref/europeanproject`    | 欧洲资助项目      |
| doctype         | `/ref/doctype`            | 文献类型          |
| domain          | `/ref/domain`             | 学科领域          |
| instance        | `/ref/instance`           | HAL 门户实例      |
| journal         | `/ref/journal`            | 期刊目录          |
| metadata        | `/ref/metadata`           | 元数据定义        |
| metadatalist    | `/ref/metadatalist`       | 元数据列表        |
| structure       | `/ref/structure`          | 研究机构／组织    |

未在这份参考目录中列独立 conference 目录；按 `conferenceTitle_t` 查会议文献与独立会议实体搜索是两件事。

### 12.2 官方 doctype：31 个顶层类型

| 代码          | 官方法文标签                                        | 中文含义                           |
| ------------- | --------------------------------------------------- | ---------------------------------- |
| `ART`         | Article dans une revue                              | 期刊文章                           |
| `COMM`        | Communication dans un congrès                       | 会议交流／会议报告                 |
| `POSTER`      | Poster de conférence                                | 会议海报                           |
| `PROCEEDINGS` | Proceedings/Recueil des communications              | 会议录                             |
| `ISSUE`       | N°spécial de revue/special issue                    | 期刊专刊／特刊                     |
| `OUV`         | Ouvrages                                            | 图书                               |
| `COUV`        | Chapitre d'ouvrage                                  | 图书章节                           |
| `BLOG`        | Article de blog scientifique                        | 科学博客文章                       |
| `NOTICE`      | Notice d’encyclopédie ou de dictionnaire            | 百科全书／词典条目                 |
| `TRAD`        | Traduction                                          | 翻译                               |
| `PATENT`      | Brevet                                              | 专利                               |
| `OTHER`       | Autre publication scientifique                      | 其他科学出版物                     |
| `UNDEFINED`   | Pré-publication, Document de travail                | 预印本／工作论文                   |
| `REPORT`      | Rapport                                             | 报告                               |
| `THESE`       | Thèse                                               | 博士学位论文                       |
| `HDR`         | HDR                                                 | 法国指导研究资格论文               |
| `LECTURE`     | Cours                                               | 课程材料                           |
| `MEM`         | Mémoire d'étudiant                                  | 学生论文                           |
| `IMG`         | Image                                               | 图片                               |
| `VIDEO`       | Vidéo                                               | 视频                               |
| `SON`         | Son                                                 | 声音／音频                         |
| `MAP`         | Carte                                               | 地图                               |
| `SOFTWARE`    | Logiciel                                            | 软件                               |
| `PRESCONF`    | Document associé à des manifestations scientifiques | 学术活动相关材料                   |
| `CREPORT`     | Chapitre de rapport                                 | 报告章节                           |
| `ETABTHESE`   | Thèse d'établissement                               | 机构学位论文                       |
| `MEMLIC`      | typdoc_MEMLIC                                       | 学士阶段论文（接口标签尚未本地化） |
| `NOTE`        | Note de lecture                                     | 阅读笔记                           |
| `OTHERREPORT` | Autre rapport, séminaire, workshop                  | 其他报告、研讨会、工作坊材料       |
| `REPACT`      | Rapport d'activité                                  | 活动报告                           |
| `SYNTHESE`    | Notes de synthèse                                   | 综合说明／综述笔记                 |

官方响应还列出以下全部子类：**25 个父子关系项、20 个不同子类代码**。`REPORT` 与 `CREPORT` 共用部分子类代码，按父级保留，不把重复关系算成新的代码。

| 父级        | 子类代码       | 官方标签                                        | 中文含义       |
| ----------- | -------------- | ----------------------------------------------- | -------------- |
| `ART`       | `ARTREV`       | article de synthèse                             | 综述文章       |
| `ART`       | `DATAPAPER`    | data paper                                      | 数据论文       |
| `ART`       | `BOOKREVIEW`   | compte-rendu de lecture                         | 书评           |
| `OUV`       | `CRIT`         | édition critique                                | 校勘／评注版   |
| `OUV`       | `MANUAL`       | manuel                                          | 手册／教材     |
| `OUV`       | `SYNTOUV`      | ouvrage de synthèse                             | 综合性著作     |
| `OUV`       | `DICTIONARY`   | dictionnaire, encyclopédie                      | 词典／百科全书 |
| `UNDEFINED` | `PREPRINT`     | preprint/prepublication                         | 预印本         |
| `UNDEFINED` | `WORKINGPAPER` | working paper                                   | 工作论文       |
| `REPORT`    | `RESREPORT`    | rapport de recherche                            | 研究报告       |
| `REPORT`    | `TECHREPORT`   | rapport technique                               | 技术报告       |
| `REPORT`    | `FUNDREPORT`   | rapport contrat/projet                          | 合同／项目报告 |
| `REPORT`    | `EXPERTREPORT` | rapport d’expertise collective                  | 集体专家报告   |
| `REPORT`    | `DMP`          | plan de gestion de données/data management plan | 数据管理计划   |
| `REPORT`    | `RESPROT`      | Protocole de recherche                          | 研究方案       |
| `IMG`       | `PHOTOGRAPHY`  | photographie                                    | 摄影           |
| `IMG`       | `DRAWING`      | dessin                                          | 绘图           |
| `IMG`       | `ILLUSTRATION` | illustration                                    | 插图           |
| `IMG`       | `GRAVURE`      | gravure                                         | 版画           |
| `IMG`       | `GRAPHICS`     | image de synthèse                               | 计算机合成图像 |
| `CREPORT`   | `RESREPORT`    | rapport de recherche                            | 研究报告       |
| `CREPORT`   | `TECHREPORT`   | rapport technique                               | 技术报告       |
| `CREPORT`   | `FUNDREPORT`   | rapport contrat/projet                          | 合同／项目报告 |
| `CREPORT`   | `EXPERTREPORT` | rapport d’expertise collective                  | 集体专家报告   |
| `CREPORT`   | `DMP`          | plan de gestion de données/data management plan | 数据管理计划   |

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

| 大类             | 该大类下词表项数（含自身） |
| ---------------- | -------------------------- |
| `dataset`        | 1                          |
| `event`          | 1                          |
| `image`          | 7                          |
| `lesson`         | 1                          |
| `model`          | 1                          |
| `other`          | 1                          |
| `physicalobject` | 1                          |
| `poster`         | 1                          |
| `presentation`   | 1                          |
| `publication`    | 24                         |
| `software`       | 2                          |
| `video`          | 1                          |
| `workflow`       | 1                          |

完整 43 项如下，使用当前词表原始 ID；这些 ID 不应不经版本转换就直接填入旧版 `subtype` 参数。

| 当前官方 id                         | 官方英文名称           | 中文含义       | 大类             |
| ----------------------------------- | ---------------------- | -------------- | ---------------- |
| `publication-annotationcollection`  | Annotation collection  | 标注集合       | `publication`    |
| `publication-book`                  | Book                   | 图书           | `publication`    |
| `publication-section`               | Book chapter           | 图书章节       | `publication`    |
| `software-computationalnotebook`    | Computational notebook | 计算笔记本     | `software`       |
| `publication-conferencepaper`       | Conference paper       | 会议论文       | `publication`    |
| `publication-conferenceproceeding`  | Conference proceeding  | 会议录         | `publication`    |
| `publication-datapaper`             | Data paper             | 数据论文       | `publication`    |
| `dataset`                           | Dataset                | 数据集         | `dataset`        |
| `image-diagram`                     | Diagram                | 示意图         | `image`          |
| `image-drawing`                     | Drawing                | 绘图           | `image`          |
| `event`                             | Event                  | 事件／活动     | `event`          |
| `image-figure`                      | Figure                 | 图件           | `image`          |
| `image`                             | Image                  | 图片           | `image`          |
| `publication-journal`               | Journal                | 期刊资源       | `publication`    |
| `publication-article`               | Journal article        | 期刊文章       | `publication`    |
| `lesson`                            | Lesson                 | 课程材料       | `lesson`         |
| `model`                             | Model                  | 模型           | `model`          |
| `image-other`                       | Other                  | 其他图片       | `image`          |
| `other`                             | Other                  | 其他资源       | `other`          |
| `publication-other`                 | Other                  | 其他出版物     | `publication`    |
| `publication-datamanagementplan`    | Output management plan | 成果管理计划   | `publication`    |
| `publication-patent`                | Patent                 | 专利           | `publication`    |
| `publication-peerreview`            | Peer review            | 同行评审       | `publication`    |
| `image-photo`                       | Photo                  | 照片           | `image`          |
| `physicalobject`                    | Physical object        | 实物           | `physicalobject` |
| `image-plot`                        | Plot                   | 数据图         | `image`          |
| `poster`                            | Poster                 | 海报           | `poster`         |
| `publication-preprint`              | Preprint               | 预印本         | `publication`    |
| `presentation`                      | Presentation           | 演示／报告     | `presentation`   |
| `publication-deliverable`           | Project deliverable    | 项目交付物     | `publication`    |
| `publication-milestone`             | Project milestone      | 项目里程碑     | `publication`    |
| `publication-proposal`              | Proposal               | 提案           | `publication`    |
| `publication`                       | Publication            | 出版物         | `publication`    |
| `publication-report`                | Report                 | 报告           | `publication`    |
| `software`                          | Software               | 软件           | `software`       |
| `publication-softwaredocumentation` | Software documentation | 软件文档       | `publication`    |
| `publication-standard`              | Standard               | 标准           | `publication`    |
| `publication-taxonomictreatment`    | Taxonomic treatment    | 生物分类学处理 | `publication`    |
| `publication-technicalnote`         | Technical note         | 技术说明       | `publication`    |
| `publication-dissertation`          | Thesis                 | 学位论文       | `publication`    |
| `video`                             | Video/Audio            | 视频／音频     | `video`          |
| `workflow`                          | Workflow               | 工作流         | `workflow`       |
| `publication-workingpaper`          | Working paper          | 工作论文       | `publication`    |

### 13.3 开发文档仍列有旧版上传类型

为区分当前词表与旧版兼容接口，保留旧文档全部枚举：

| 旧版字段           | 数量 | 官方全部值                                                                                                                                                                                                                                                               |
| ------------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `upload_type`      | 10   | `publication`、`poster`、`presentation`、`dataset`、`image`、`video`、`software`、`lesson`、`physicalobject`、`other`                                                                                                                                                    |
| `publication_type` | 18   | `annotationcollection`、`book`、`section`、`conferencepaper`、`datamanagementplan`、`article`、`patent`、`preprint`、`deliverable`、`milestone`、`proposal`、`report`、`softwaredocumentation`、`taxonomictreatment`、`technicalnote`、`thesis`、`workingpaper`、`other` |
| `image_type`       | 6    | `figure`、`plot`、`drawing`、`diagram`、`photo`、`other`                                                                                                                                                                                                                 |

这三行是不同层级，不能相加成 34 个互斥大类；也不能忽略当前 43 项词表中新增的内容。

**旧项目限制**：固定 `type=publication&subtype=preprint`，仅取预印本；没有搜索 Zenodo 的期刊文章、会议论文、学位论文、数据集或软件等其他资源。

## 附录 A：PubMed 官方 Search field tags 全部 51 项

保留官方表的原始标签写法。少数行本身不列短标签，不能擅自为它们编造缩写。

| 序号 | 官方字段／标签                        |
| ---- | ------------------------------------- |
| 1    | Affiliation [ad]                      |
| 2    | All Fields [all]                      |
| 3    | Article Identifier [aid]              |
| 4    | Author [au]                           |
| 5    | Author Identifier [auid]              |
| 6    | Book [book]                           |
| 7    | Comment Correction Type               |
| 8    | Completion Date [dcom]                |
| 9    | Conflict of Interest Statement [cois] |
| 10   | Corporate Author [cn]                 |
| 11   | Create Date [crdt]                    |
| 12   | EC/RN Number [rn]                     |
| 13   | Editor [ed]                           |
| 14   | Entry Date [edat]                     |
| 15   | Filter [filter] [sb]                  |
| 16   | First Author Name [1au]               |
| 17   | Full Author Name [fau]                |
| 18   | Full Investigator Name [fir]          |
| 19   | Grants and Funding [gr]               |
| 20   | Investigator [ir]                     |
| 21   | ISBN [isbn]                           |
| 22   | Issue [ip]                            |
| 23   | Journal [ta]                          |
| 24   | Language [la]                         |
| 25   | Last Author Name [lastau]             |
| 26   | Location ID [lid]                     |
| 27   | MeSH Date [mhda]                      |
| 28   | MeSH Major Topic [majr]               |
| 29   | MeSH Subheadings [sh]                 |
| 30   | MeSH Terms [mh]                       |
| 31   | Modification Date [lr]                |
| 32   | NLM Unique ID [jid]                   |
| 33   | Other Term [ot]                       |
| 34   | Owner                                 |
| 35   | Pagination [pg]                       |
| 36   | Personal Name as Subject [ps]         |
| 37   | Pharmacological Action [pa]           |
| 38   | Place of Publication [pl]             |
| 39   | PMCID and MID                         |
| 40   | PMID [pmid]                           |
| 41   | Publication Date [dp]                 |
| 42   | Publication Type [pt]                 |
| 43   | Publisher [pubn]                      |
| 44   | Secondary Source ID [si]              |
| 45   | Subset [sb]                           |
| 46   | Supplementary Concept [nm]            |
| 47   | Text Words [tw]                       |
| 48   | Title [ti]                            |
| 49   | Title/Abstract [tiab]                 |
| 50   | Transliterated Title [tt]             |
| 51   | Volume [vi]                           |

## 附录 B：Europe PMC 官方字段目录全部 143 项

以下为 `/fields?format=json` 本轮返回的完整原值。包括业务字段、全文分段、检索辅助字段；字段存在不保证每条记录都有对应数据，也不表示每个字段都适合产品筛选。

```text
ABBR, ABSTRACT, ACCESSION_ID, ACCESSION_TYPE, ACK_FUND
AFF, ALL_FIELDS, ANNOTATION_PROVIDER, ANNOTATION_TYPE, APPENDIX
ARXPR_PUBS, AUTH, AUTHORID, AUTHORID_TYPE, AUTHOR_ROLES
AUTH_COLLECTIVE_LIST, AUTH_CON, AUTH_FIRST, AUTH_LAST, AUTH_MAN
AUTH_MAN_ID, BACK, BACK_NOREF, BODY, BOOK_ID
CASE, CHEBITERM, CHEBITERM_ID, CHEBI_PUBS, CHEM
CHEMBL_PUBS, CITED, CITES, COMP_INT, CONCL
CREATION_DATE, DATA_AVAILABILITY, DISCUSS, DISEASE, DISEASE_ID
DOI, ED, EMBARGO_DATE, EMBL_PUBS, EMBL_ROR_ID
EPMC_AUTH_MAN, ESSN, EXPERIMENTAL_METHOD, EXPERIMENTAL_METHOD_ID, EXT_ID
E_PDATE, FIG, FIRST_IDATE, FIRST_IDATE_D, FIRST_PDATE
FT_CDATE, FT_CDATE_D, FT_ID, FUNDER_INITIATIVE, GENE_PROTEIN
GOTERM, GOTERM_ID, GRANT_AGENCY, GRANT_AGENCY_ID, GRANT_ID
HAS_ABSTRACT, HAS_ARXPR, HAS_BOOK, HAS_CHEBI, HAS_CHEMBL
HAS_DATA, HAS_DOI, HAS_EMBL, HAS_FREE_FULLTEXT, HAS_FT
HAS_FULLTEXT, HAS_FULLTEXTDATA, HAS_INTACT, HAS_INTERPRO, HAS_LABSLINKS
HAS_OMIM, HAS_PDB, HAS_PDF, HAS_PREPRINT, HAS_PRIDE
HAS_PUBLISHED_VERSION, HAS_REFLIST, HAS_SUPPL, HAS_TM, HAS_UNIPROT
HAS_VERSION_EVALUATIONS, HAS_XREFS, INDEX_DATE, INTACT_PUBS, INTERPRO_PUBS
INTRO, INVESTIGATOR, IN_EPMC, IN_PMC, ISBN
ISSN, ISSUE, JOURNAL, KEYWORD, KW
LABS_PUBS, LANG, LICENSE, METHODS, NIH_AUTH_MAN
OMIM_PUBS, OPEN_ACCESS, ORGANISM, ORGANISM_ID, ORG_ID
OTHER, PARENT_TITLE, PDB_PUBS, PMCID, PRIDE_PUBS
PUBLISHER, PUB_TYPE, PUB_YEAR, P_PDATE, QN1
QN2, REF, REFFED_BY, RESOURCE_NAME, RESULTS
SERIES_NAME, SHARD, SRC, SUPPL, TABLE
TITLE, TITLE_ABS, UNIPROT_PUBS, UPDATE_DATE, VOLUME
_version_, text_hl, text_synonyms
```

## 附录 C：官方证据与尚未核实项

原始文档正文／词表快照保存在 [api-capabilities-audit](api-capabilities-audit/)。其中 HTTP 200 不一定代表读到了文档，例如验证码与 JS 空壳页已排除，下面按有效正文说明，不按状态码凑成功数量。

| 平台       | 本地证据                                                                        | 核查结论                                                |
| ---------- | ------------------------------------------------------------------------------- | ------------------------------------------------------- |
| OpenAlex   | [openalex_endpoints.json](api-capabilities-audit/openalex_endpoints.json)       | 有效：完整端点索引                                      |
| OpenAlex   | [openalex_types.json](api-capabilities-audit/openalex_types.json)               | 有效：25 项 works 类型                                  |
| OpenAlex   | [openalex_source_types.json](api-capabilities-audit/openalex_source_types.json) | 有效：6 项来源类型及 metadata 例外说明                  |
| Crossref   | [crossref_readme.json](api-capabilities-audit/crossref_readme.json)             | 有效：官方 REST README                                  |
| Crossref   | [crossref_types.json](api-capabilities-audit/crossref_types.json)               | 有效：30 项类型 JSON                                    |
| arXiv      | [arxiv.json](api-capabilities-audit/arxiv.json)                                 | 有效：完整 API 手册                                     |
| Europe PMC | [epmc_fields.json](api-capabilities-audit/epmc_fields.json)                     | 有效：143 个字段原值                                    |
| Europe PMC | [epmc_tools.json](api-capabilities-audit/epmc_tools.json)                       | 有效：官方组织工具仓库 README，提及文章／资助／标注 API |
| Europe PMC | [epmc_doc.json](api-capabilities-audit/epmc_doc.json)                           | 未取得正文：REST 官网文档 403                           |
| Europe PMC | [epmc_help.json](api-capabilities-audit/epmc_help.json)                         | 未取得正文：Help 403                                    |
| PubMed     | [pubmed.json](api-capabilities-audit/pubmed.json)                               | 有效：Help，82 项类型与 51 项字段                       |
| PubMed     | [pubmed_eutils.json](api-capabilities-audit/pubmed_eutils.json)                 | 非有效手册：验证码页                                    |
| DBLP       | [dblp_blog_updates.json](api-capabilities-audit/dblp_blog_updates.json)         | 有效：作者书目与单篇导出 API                            |
| DBLP       | [dblp_blog_sparql.json](api-capabilities-audit/dblp_blog_sparql.json)           | 有效：SPARQL API 官方说明                               |
| DBLP       | [dblp_api_faq.json](api-capabilities-audit/dblp_api_faq.json)                   | 非有效文档：反爬页；简单搜索参数／类型标签未核实        |
| DBLP       | [dblp_venue_api.json](api-capabilities-audit/dblp_venue_api.json)               | 非有效业务响应：反爬页                                  |
| DBLP       | [dblp_author_api.json](api-capabilities-audit/dblp_author_api.json)             | 未取得业务响应：超时                                    |
| DOAJ       | [doaj.json](api-capabilities-audit/doaj.json)                                   | 有效：API v4 搜索使用说明                               |
| DOAJ       | [doaj_author_query.json](api-capabilities-audit/doaj_author_query.json)         | 有效：官方 API 作者字段查询小样本，pageSize=1           |
| OSF        | [osf_spec.json](api-capabilities-audit/osf_spec.json)                           | 有效：完整 API 规范；从规范提取顶层集合和过滤字段       |
| PsyArXiv   | [osf_psyarxiv.json](api-capabilities-audit/osf_psyarxiv.json)                   | 有效：官方 provider 记录                                |
| SocArXiv   | [osf_socarxiv.json](api-capabilities-audit/osf_socarxiv.json)                   | 有效：官方 provider 记录                                |
| SocArXiv   | [socarxiv_faq.json](api-capabilities-audit/socarxiv_faq.json)                   | 有效：3 个稿件阶段                                      |
| HAL        | [hal.json](api-capabilities-audit/hal.json)                                     | 有效：Search API 说明                                   |
| HAL        | [hal_ref.json](api-capabilities-audit/hal_ref.json)                             | 有效：11 个参考目录                                     |
| HAL        | [hal_types.json](api-capabilities-audit/hal_types.json)                         | 有效：31 顶层类型及完整子类关系                         |
| HAL        | [hal_fields.json](api-capabilities-audit/hal_fields.json)                       | 有效：完整字段模型                                      |
| Zenodo     | [zenodo.json](api-capabilities-audit/zenodo.json)                               | 有效：开发文档；含旧版类型与资源搜索方向                |
| Zenodo     | [zenodo_types.json](api-capabilities-audit/zenodo_types.json)                   | 有效：当前完整 43 项资源类型词表，无下一页              |

DBLP DTD 的已保存官方原文单独见 [api-type-audit/additional-references.json](api-type-audit/additional-references.json)。本轮没有把搜索引擎摘要、HTTP 200 验证码页或失败请求当作官方完整清单依据。

## 附录 D：旧项目调用范围的代码依据

| 内容                      | 文件                                                                 |
| ------------------------- | -------------------------------------------------------------------- |
| 旧项目平台注册关系        | [papers.py](D:/项目/paper-fetcher/backend/app/api/routes/papers.py)  |
| Crossref 固定期刊文章条件 | [crossref.py](D:/项目/paper-fetcher/backend/app/sources/crossref.py) |
| OSF 与 provider 入口      | [osf.py](D:/项目/paper-fetcher/backend/app/sources/osf.py)           |
| HAL 固定 UNDEFINED        | [hal.py](D:/项目/paper-fetcher/backend/app/sources/hal.py)           |
| Zenodo 固定预印本         | [zenodo.py](D:/项目/paper-fetcher/backend/app/sources/zenodo.py)     |

本报告补充 [论文 API 字段核查](论文API字段核查.md) 和 [论文 API 类型核查](论文API类型核查.md)：前两份主要记录此前字段／样本核查，本报告记录官方声明范围。若官方文档、当前 API 和旧适配器有差异，按本报告的证据说明逐项处理，不把三者混为一谈。
