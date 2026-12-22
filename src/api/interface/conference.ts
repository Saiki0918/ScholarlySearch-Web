import {
  requestManage,
  type ManageRequestOptions,
  type PageParams,
  type PageResult,
} from '../http/manage'

export type ConferenceRating = 'A' | 'B' | 'C'
export type ConferenceSubmissionStatus = 'upcoming' | 'pending' | 'closed'
export type ConferenceDeadlineKind = 'abstract' | 'paper' | 'rebuttal' | 'decision'

export interface ConferenceSearchParams extends PageParams {
  /** 后端优先使用手选领域。未指定 field 时，才用关键词匹配领域。 */
  keyword?: string
  q?: string
  year?: number
  rating?: ConferenceRating | ''
  field?: string
  status?: 'all' | 'opening' | ConferenceSubmissionStatus
  sort?: 'deadline' | 'name'
}

export interface ConferenceNextSubmission {
  roundNumber: number
  kind: 'abstract' | 'paper'
  deadlineAtUtc: string
}

interface ConferenceEdition {
  /** 后端的会议届次 ID，用于查询该届详情。 */
  id: number
  year: number
  name: string
  shortName: string
  rating: ConferenceRating
  field: string
  submissionStatus: ConferenceSubmissionStatus
  nextSubmission: ConferenceNextSubmission | null
}

export interface ConferenceListItem extends ConferenceEdition {
  topicScore?: number
}

export interface ConferenceSearchResult extends PageResult<ConferenceListItem> {
  directions: { field: string; name: string; score: number }[]
  matchMode: 'semantic' | null
  serverNowUtc: string
  lastSyncedAtUtc: string | null
}

export interface ConferenceDeadline {
  roundNumber: number
  kind: ConferenceDeadlineKind
  roundNote: string | null
  deadlineAtUtc: string | null
  deadlineText: string | null
}

export interface ConferenceDetail extends ConferenceEdition {
  conferenceKey: string
  sourceEditionId: string
  websiteUrl: string | null
  eventDate: string | null
  place: string | null
  sourceTimezone: string | null
  openingAtUtc: string | null
  openingText: string | null
  openingIsDerived: boolean | null
  fetchedAt: string
  abstractDeadlineAtUtc: string | null
  paperDeadlineAtUtc: string | null
  rebuttalDeadlineAtUtc: string | null
  decisionDeadlineAtUtc: string | null
  nextDeadlineAtUtc: string | null
  acceptanceRate: number | null
  acceptanceRateYear: number | null
  recentPapersLinks: { label: string; url: string }[]
  deadlines: ConferenceDeadline[]
  serverNowUtc: string
}

export function searchConferences(
  params: ConferenceSearchParams = {},
  options: ManageRequestOptions = {},
) {
  return requestManage<ConferenceSearchResult>({
    ...options,
    url: '/api/conferences/search',
    method: 'post',
    headers: { 'Content-Type': 'application/json' },
    timeout: 30000,
    data: params,
  })
}

export function getConferenceDetail(id: number | string, options: ManageRequestOptions = {}) {
  return requestManage<ConferenceDetail>({
    ...options,
    url: '/api/conferences/detail',
    method: 'get',
    params: { id },
  })
}
