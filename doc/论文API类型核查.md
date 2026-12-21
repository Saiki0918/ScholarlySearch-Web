# 旧项目 API 文献类型核查

核查日期：2026-11-05。旧项目：`D:\项目\paper-fetcher`。

本次先读取实际来源注册表与适配器，再进行少量实时 HTTP 元数据请求。没有运行下载、逐篇作者/PDF 补查或修改旧业务代码。原始 API 类型在转换成旧 `Paper` 前提取，避免类型字段在旧转换过程中被丢弃。

本报告区分三件事：旧查询实际限定的范围、本次取得的样本、平台 API 可以检索的更广范围。少量样本不能穷尽平台类型；请求失败也不代表平台不支持该类文献。扩展查询只用于核查，尚未接入项目。

## 1. 各入口的范围与本次结果

注册表有 16 个入口，共用 10 套检索 API。四个 Europe PMC 包装入口不是四套独立原生检索 API；OSF 与其两个社区也有包含、重叠关系。

| 旧项目入口      | 按旧代码查询时的范围                                    | 本次实时请求结果                                                                                   | API/平台更广范围与分类注意事项                                                                                                                                            |
| --------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| OpenAlex        | 未限制文献类型                                          | 搜索返回 HTTP 429，停止后续该 API 请求；官方类型说明页成功读取                                     | 期刊研究/综述、会议全文/摘要、预印本、图书/章节、学位论文、报告、标准等；另有数据集和软件。部分新增类型仍在逐步覆盖，不能只凭单一 `type` 判断全部论文                     |
| Crossref        | 请求固定 `filter=type:journal-article`                  | 5 条旧范围样本均为 `journal-article`；类型目录及六组扩展类型请求成功                               | API 还支持 `proceedings-article`、`posted-content`、`book-chapter`、`report`、`dissertation`、`standard` 等。旧代码另有类型白名单，扩大范围不能只移除查询过滤             |
| arXiv           | arXiv 托管的学术稿件                                    | Atom 搜索成功，5 条样本有期刊或会议/研讨会发表线索                                                 | 主要提供公开稿件版本；可能已经正式发表。不是全部记录都能仅靠原生 API 确认最终载体，不应将所有 arXiv 结果一律认定为尚未发表的预印本                                        |
| Europe PMC      | 无总类型限制，生物医学相关文献                          | 初次关键词查询 HTTP 503，较晚一次小查询超时；本轮没有成功的搜索样本。字段目录接口成功              | 索引涉及期刊文献、预印本，以及部分会议摘要、图书/章节等；不是覆盖全部学科会议的数据库。需读取 `source`、`pubTypeList` 及来源元数据分别判断                                |
| bioRxiv         | Europe PMC 中 `SRC:PPR AND PUBLISHER:"bioRxiv"`         | HTTP 503                                                                                           | 当前入口仅检索被 Europe PMC 索引的相应预印本，不代表 bioRxiv 原生 API 或全库覆盖                                                                                          |
| medRxiv         | Europe PMC 中 `SRC:PPR AND PUBLISHER:"medRxiv"`         | HTTP 503                                                                                           | 同上，发布平台为 medRxiv                                                                                                                                                  |
| ChemRxiv        | Europe PMC 中 `SRC:PPR AND PUBLISHER:"ChemRxiv"`        | HTTP 503                                                                                           | 同上，发布平台为 ChemRxiv                                                                                                                                                 |
| Research Square | Europe PMC 中 `SRC:PPR AND PUBLISHER:"Research Square"` | HTTP 503                                                                                           | 同上，发布平台为 Research Square                                                                                                                                          |
| PubMed          | `db=pubmed`，未按 publication type 限制                 | 关键词 ESearch 和已知 PMID 的 EFetch 均超时；本轮没有成功样本                                      | 以生物医学期刊文献为主，包含研究、综述、临床试验、病例报告、指南、社论、来信等内容类型，也涉及在线图书内容。旧 XML 解析只处理 `PubmedArticle`，未处理 `PubmedBookArticle` |
| DBLP            | 未按文献类型限制                                        | 搜索返回 HTTP 202，但不能解析为预期 JSON；官方 XML DTD 成功读取                                    | 计算机期刊、会议/研讨会论文、图书/章节、部分学位论文、非正式出版物（如 CoRR 稿件）等。会议录整卷/编辑记录不等于一篇会议论文；DTD 能证明数据模型，不能冒充本轮搜索样本     |
| DOAJ            | 只检索 articles 集合                                    | 搜索成功，5 条样本均带期刊名称、ISSN 等信息                                                        | OA 期刊文章；可能有研究、综述等内容。样本没有统一的细分 article-type 字段，不宜假设所有记录都能区分研究/综述                                                              |
| OSF             | `/v2/preprints/` 集合，不是全部 OSF 项目                | 首次超时，稍后的另一关键词查询成功，2 条记录为 `type=preprints`                                    | 当前入口为预印本资源；OSF 网站还承载项目、数据等，不在这条查询范围内。JSON:API 的 `type` 是资源类别，不等于细粒度文章类型                                                 |
| PsyArXiv        | OSF 的 psyarxiv provider 预印本集合                     | 成功，2 条记录为 `type=preprints`                                                                  | 心理学相关社区稿件；不保证只有原始研究，也可能有综述稿等                                                                                                                  |
| SocArXiv        | OSF 的 socarxiv provider 预印本集合                     | 成功，2 条记录为 `type=preprints`                                                                  | 社会科学相关社区稿件；不能因为名称带 arXiv 就认为它调用 arXiv API                                                                                                         |
| HAL             | 固定 `fq=docType_s:UNDEFINED`，即预发表稿/工作论文      | 首次超时，后续请求成功；取得 `UNDEFINED/PREPRINT` 样本；不加类型限制的聚合与学位论文扩展请求也成功 | 更广范围有 `ART` 期刊文章、`COMM` 会议交流、`THESE` 博士论文、`COUV` 书籍章节、`OUV` 图书、`REPORT` 报告、`POSTER` 海报等。`COMM` 不自动保证是完整会议论文                |
| Zenodo          | 固定 `type=publication&subtype=preprint`                | 旧范围搜索成功，5 条均标记 Preprint；解除类型限制后的类型聚合成功                                  | 同关键词还能检索期刊文章、会议论文、报告、图书/章节、工作论文、学位论文，以及数据集、软件、海报、演示等。类型可由提交者填写，不应把所有标记都当作经过独立核准             |

成功取得搜索样本的入口：Crossref、arXiv、DOAJ、OSF、PsyArXiv、SocArXiv、HAL、Zenodo。OpenAlex、Europe PMC 及其四个包装入口、PubMed、DBLP 本轮未取得有效搜索样本；相关范围依据源码、官方类型资料或此前已记录的核查，不能标成此次实测全部通过。

## 2. 可复核的样本与发现

### Crossref：不止三类，但旧查询屏蔽了其他类型

本次 `/types` 返回类型目录；以下是另外用类型过滤取得的真实文献，不是仅从目录猜测：

| 类型                  | 样本 DOI                             | 说明                                                                           |
| --------------------- | ------------------------------------ | ------------------------------------------------------------------------------ |
| `proceedings-article` | `10.14293/gof.23.06`                 | Federated Machine Learning for Systems Medicine，有会议事件信息                |
| `posted-content`      | `10.52843/cassyni.ftzlk9`            | 本次样本 `subtype=other`，不能将所有 posted-content 等同于预印本               |
| `book-chapter`        | `10.1093/oso/9780198828044.003.0003` | Machine learning with sklearn，隶属 Fundamentals of Machine Learning           |
| `report`              | `10.21236/ada223732`                 | Machine Learning；报告类型仍需判断具体内容是否适合检索目标                     |
| `dissertation`        | `10.5463/thesis.1570`                | Efficient Machine Learning for Time-Varying Data                               |
| `standard`            | `10.3403/30374632u`                  | Framework for Artificial Intelligence (AI) Systems Using Machine Learning (ML) |

旧范围的 `journal-article` 还命中了标题为 **Editorial: Human and Machine Learning** 的记录（DOI `10.1023/a:1022854429410`）。因此 `journal-article` 不是“原创研究”保证，研究、综述、社论等还需额外类型证据，不能仅凭载体给全部记录同样的质量待遇。

Crossref 的 `journal`、`journal-issue`、`proceedings`、`book-series` 等也会出现在类型目录中，但可能是期刊、整期、整本会议录或丛书的记录，不是一篇可直接放进论文列表的文章。

### arXiv：论文载体和当前可读版本要区分

本次 `2201.12150v2` 的 `journal_ref` 指向 Machine Learning，另有 DOI `10.1007/s10994-024-06619-7`；其他样本含 ICLR Workshop、IEEE WCCI 等发表线索。这表明来自 arXiv 的链接可能是正式期刊/会议论文的公开稿件。

`journal_ref` 或作者备注只是核对线索；需要确认正式发表关系，再决定放入哪条展示队列。不能仅因来自预印本平台而长期重复占用预印本名额，也不能仅因备注提及会议就断言已录用。

### HAL、Zenodo：可提供额外有价值文献，也可能混入非论文成果

HAL 本次取得 `tel-04828514` 和 `tel-02935929`，两者 `docType_s=THESE`；它们来自扩展类型查询，旧适配器的 `UNDEFINED` 条件不会返回它们。

Zenodo 解除类型限制后，API 聚合确认同一关键词下存在 Journal article、Conference paper、Report、Book、Book chapter、Working paper、Thesis、Dataset、Software、Presentation、Poster 等类型。聚合只证明这些类型有命中，不代表每种都已抽取逐条全文样本。

旧 Zenodo 查询取得的 `22235275`、`22238050` 虽然标记 Preprint，标题却为 Artifacts for ... (Part 1/2)。这提示应保留原始类型证据，并对明显的论文附件/研究产物设置处理规则，不能认为提交者标签天然准确。

OSF 样本里的 `is_published=true` 表示预印本资源已公开发布，**不等于已经由期刊或会议正式出版**；同名字段不能直接跨平台通用解释。

## 3. 除三类之外，哪些值得考虑

| 文献/成果                     | 对用户的价值                                                | 对当前项目的建议（待确认）                                                                         |
| ----------------------------- | ----------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 学位论文                      | 背景、推导、实验和实现往往更完整，适合入门及复现            | 值得后续支持，可保留为独立的类型值；不套用 JIF/CCF。学位授予不等于期刊式同行评审，硕博也不保证质量 |
| 研究报告、技术报告、工作论文  | 机构研究、技术细节、新方法或政策数据，有时尚未进入期刊/会议 | 值得后续支持；预印本与工作论文有交叠，应按来源信息保留原类型，不机械重复分类                       |
| 学术图书、专著与章节          | 系统梳理、方法论、成熟知识，部分章节也发表原创研究          | 可后续支持，整本图书与单章需分清；LNCS 等会议录章节还要结合会议关系判断，不能统一视为普通书籍章节  |
| 技术标准、规范                | 对工程实现、实验口径、互操作和合规有价值                    | 按目标领域决定是否展示，不宜自动混入三类论文的现有份额                                             |
| 会议摘要、海报、演示稿        | 获取早期研究线索、会议动态；部分医学会议摘要有发现价值      | 明确标注其完整程度，不当作与完整研究论文等量的信息证据                                             |
| 数据集、代码/软件、模型及附件 | 有助于复现、实验和应用                                      | 是有价值的研究成果，但不是论文；优先作为相关资源或以后单独支持                                     |

综述、系统综述、Meta 分析、病例报告、方法论文、数据论文、软件论文、临床试验报告等主要描述**内容或研究方式**，不能与期刊/会议/预印本简单并列为互斥载体。综述可能是期刊论文，也可能仍是预印本；数据论文是介绍数据的文章，数据集则是数据本身。

## 4. 对当前方案的影响

核查后的用户新确认：展示队列调整为期刊、会议、其他，暂定份额为 5:3:2；预印本与学位论文、研究/技术报告、工作论文、图书/章节、标准、会议摘要等其他文献归第三组，保留各自实际载体标签。第三组先沿用原预印本引用/基准顺序两路的可调策略，不声明不同载体的累计引用量已可公平比较。数据集、软件、模型及附件仍作为相关资源处理，不能因属于其他就自动当成论文；SCI/CCF 严格条件仍排除其他组。具体方案见[项目重构实现方案](./项目重构实现方案.md)。

综述、系统综述、Meta 分析按实际发表载体归组：期刊发表的综述进入期刊组，尚为预印本的综述进入其他组，不增加第四条队列、独立类或必选筛选项。

不必因此给每种文献创建单独的类。统一 `Paper` 保留展示所需属性，分类时使用 API 原始类型、载体信息与正式发表关系即可；需要支持额外类型时可以扩展类型值。

优先在标准化之前保留类型证据。旧 `Paper` 没有 `paperType`，多数转换也未保留上游 `type`；HAL 的旧 `fl` 还未请求 `docType_s`。仅拿旧前端最终收到的卡片数据，无法可靠反推所有分类。

## 5. 证据、复现范围与官方参考

- [首次请求结果](./api-type-audit/results.json)：旧查询范围、HTTP 状态、时间和公开样本字段。
- [后续及扩展请求结果](./api-type-audit/supplemental.json)：部分超时后的成功查询、扩展类型样本；不能与旧默认范围混淆。
- [基础核查脚本](./api-type-audit/probe.py)：运行 `python doc/api-type-audit/probe.py` 仅重跑首次小样本组并更新 `results.json`，不会自动重放扩展请求。扩展请求参数已保存在对应 JSON 中。
- [官方资料获取记录](./api-type-audit/references.json)与[补充资料](./api-type-audit/additional-references.json)：明确记录成功或失败；获取 PDF 未解析的，不能当成已阅读内容。
- [OpenAlex 官方 work types](https://help.openalex.org/data/work-types/)：本次成功读取，包含 25 个类型及新增类型覆盖尚低的说明。
- [Crossref 官方类型目录](https://api.crossref.org/types)：本次成功读取。
- [DBLP 官方 XML DTD](https://dblp.org/xml/dblp.dtd)：本次成功读取，用于核对记录模型。
- [HAL 类型词典](https://api.archives-ouvertes.fr/ref/doctype/?wt=json&rows=100)、[Europe PMC REST 服务](https://europepmc.org/RestfulWebService)、[PubMed 帮助](https://pubmed.ncbi.nlm.nih.gov/help/)、[Zenodo API 文档](https://developers.zenodo.org/)：用于后续对照，不表示这些说明页在本次全部成功读取。

本次未进行全库统计、覆盖率测量或载体质量评估。接口暂时不可用与文献类型不支持是两件事；重构时仍需对失败来源保留独立状态，不能把其失败解释为“没有符合条件的论文”。
