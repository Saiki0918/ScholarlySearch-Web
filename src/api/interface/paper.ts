import { requestManage, type ManageRequestOptions } from '../http/manage'
import type { ConferenceDeadline, ConferenceDetail } from './conference'
import type { JournalDetail } from './journal'

export const paperPlatforms = {
  crossref: 'Crossref',
  arxiv: 'arXiv',
  europepmc: 'Europe PMC',
} as const

export const paperSearchFields = { keyword: '关键词', author: '作者', title: '标题' } as const

export type PaperSource = keyof typeof paperPlatforms
export type PaperPlatform = 'all' | PaperSource
export type PaperSearchField = keyof typeof paperSearchFields
export type PaperKind = 'journal' | 'conference' | 'preprint' | 'other'
export type PaperPositions = Partial<Record<PaperSource, number | string>>

export interface PaperVenue {
  kind: 'journal' | 'conference'
  name: string
  shortName?: string | null
  issns?: string[]
  publisher?: string | null
  year?: number | null
  eventDate?: string | null
  place?: string | null
  websiteUrl?: string | null
  eventStart?: string | null
  eventEnd?: string | null
  proceedingsUrl?: string | null
}

export interface Paper {
  id: string
  title: string
  platforms: PaperSource[]
  url: string
  kind: PaperKind
  year: number | null
  authors: string[]
  source: string | null
  doi: string | null
  abstract: string | null
  citationCount: number | null
  isOpenAccess: boolean
  pdfUrl: string | null
  venue?: PaperVenue | null
  publishedDoi?: string | null
  publicationReference?: string | null
  matchRank?: number
  matchedAuthor?: string | null
}

export type PaperVenueLookup = { venue: PaperVenue; doi?: string } | { doi: string }

export interface PublishedConferenceProgram {
  sourceUrl: string
  programUrl: string
  acceptanceRate: number | null
  acceptanceRateNote: string | null
  openingAtUtc: string | null
  deadlines: ConferenceDeadline[]
}

export interface PaperVenueResult {
  venue: PaperVenue | null
  journal: JournalDetail | null
  conference: ConferenceDetail | null
  relatedEdition: Pick<
    ConferenceDetail,
    'id' | 'name' | 'shortName' | 'year' | 'rating' | 'field'
  > | null
  publishedProgram?: PublishedConferenceProgram | null
}

export interface PaperSearchParams {
  q: string
  platform: PaperPlatform
  field?: PaperSearchField
  pageSize?: number
  positions?: PaperPositions
}

interface PaperBatch {
  items: Paper[]
  nextPositions: PaperPositions
  failedPositions: PaperPositions
}

export function searchPapers(params: PaperSearchParams, options: ManageRequestOptions = {}) {
  return requestManage<PaperBatch>({
    ...options,
    url: '/api/papers/search',
    method: 'post',
    headers: { 'Content-Type': 'application/json' },
    timeout: 20000,
    data: params,
  })
}

export function getPaperVenue(params: PaperVenueLookup, options: ManageRequestOptions = {}) {
  return requestManage<PaperVenueResult>({
    ...options,
    url: '/api/papers/venue',
    method: 'post',
    headers: { 'Content-Type': 'application/json' },
    timeout: 16000,
    data: params,
  })
}
