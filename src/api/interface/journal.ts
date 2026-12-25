import {
  requestManage,
  type ManageRequestOptions,
  type PageParams,
  type PageResult,
} from '../http/manage'

export type JcrQuartile = 'Q1' | 'Q2' | 'Q3' | 'Q4'
export type JournalOaType = 'diamond' | 'open' | 'hybrid' | 'not_fully_open'

export interface JournalSearchParams extends PageParams {
  /** 研究关键词。留空时按普通筛选查询。 */
  keyword?: string
  q?: string
  issn?: string
  major?: string
  /** 关键词检索指定小类时，须同时传入所属大类。 */
  minor?: string
  minIf?: number | string
  maxIf?: number | string
  sciOnly?: boolean
  jcrYear?: number
  jcrQuartile?: JcrQuartile | 'missing' | ''
  letpubPartition?: 1 | 2 | 3 | 4
  oaType?: JournalOaType | ''
  /** relevance 用于关键词检索，普通筛选可按 IF 或刊名排序。 */
  sort?: 'if' | 'name' | 'relevance'
}

export interface JournalSubject {
  major: string | null
  minor: string | null
}

export interface JournalTopicMatch {
  major: string
  minor: string | null
  score: number | null
}

export interface JournalTopicDirection {
  major: string
  score: number | null
  minors: { minor: string; score: number | null }[]
}

export interface JournalListItem {
  id: number
  name: string
  shortName: string | null
  issns: string[] | null
  impactFactor: number | null
  indexes: string[] | null
  letpubPartition: number | null
  oaType: JournalOaType | null
  websiteUrl: string | null
  submissionUrl: string | null
  recentPapersUrl: string | null
  subjects: JournalSubject[] | null
  jcrQuartiles: JcrQuartile[]
  matchedTopics?: JournalTopicMatch[]
}

export interface JournalSearchResult extends PageResult<JournalListItem> {
  jcrYear: number | null
  directions: JournalTopicDirection[]
  matchMode: 'semantic' | 'exact' | null
}

export interface JournalDetail extends JournalListItem {
  publisher: string | null
  country: string | null
  sourceUrl: string | null
  detailUrl: string | null
  scimagoSourceId: string | null
  scimagoYear: number | null
  scimagoAreas: string[] | null
  scimagoCategories: { name: string; quartile: string }[] | null
  citeScore: number | null
  sjr: number | null
  jcrYear: number | null
  ccf: { rating: string; field: string; version: string; sourceUrl: string | null }[]
  jcrPartitions: {
    jcrYear: number
    category: string
    quartile: string | null
    sourceUrl: string | null
  }[]
}

export interface JournalDirectionsResult {
  items: { name: string; count: number }[]
}

export function searchJournals(
  params: JournalSearchParams = {},
  options: ManageRequestOptions = {},
) {
  return requestManage<JournalSearchResult>({
    ...options,
    url: '/api/journals/search',
    method: 'post',
    headers: { 'Content-Type': 'application/json' },
    timeout: 30000,
    data: params,
  })
}

/** 省略 major 时查询大类，指定 major 时查询该大类下的小类。 */
export function getJournalDirections(major?: string, options: ManageRequestOptions = {}) {
  return requestManage<JournalDirectionsResult>({
    ...options,
    url: '/api/journals/directions',
    method: 'get',
    params: { major },
  })
}

export function getJournalDetail(
  id: number,
  jcrYear: number | null,
  options: ManageRequestOptions = {},
) {
  return requestManage<JournalDetail>({
    ...options,
    url: '/api/journals/detail',
    method: 'get',
    params: { id, jcrYear },
  })
}
