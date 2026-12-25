import type { Paper, PaperVenue, PaperVenueLookup } from '@/api/interface/paper'

export function paperVenue(paper: Paper): PaperVenue | null {
  if (paper.venue) return paper.venue
  // 之前已收藏的论文可能只有 source 字段。继续允许从刊名或 DOI 打开资料。
  if (paper.venue === undefined && paper.kind === 'journal' && paper.source) {
    return { kind: 'journal', name: paper.source }
  }
  if (paper.venue === undefined && paper.kind === 'conference' && paper.source && !paper.doi) {
    return { kind: 'conference', name: paper.source }
  }
  return null
}

export function paperVenueLookup(paper: Paper): PaperVenueLookup | null {
  const venue = paperVenue(paper)
  const doi =
    paper.publishedDoi || (['journal', 'conference'].includes(paper.kind) ? paper.doi : null)
  if (venue) return { venue, ...(doi && venue.kind === 'conference' ? { doi } : {}) }
  return doi ? { doi } : null
}

export function paperVenueTitle(venue: PaperVenue) {
  if (venue.kind !== 'conference' || !venue.shortName || !venue.year) return venue.name
  const year = String(venue.year)
  return venue.shortName.trim().endsWith(' ' + year)
    ? venue.shortName
    : venue.shortName + ' ' + year
}

export function mergePaperVenues(
  current: PaperVenue | null | undefined,
  incoming: PaperVenue | null | undefined,
) {
  if (!current || !incoming) return current ?? incoming ?? null
  if (current.kind !== incoming.kind) return current
  // 新一批结果可能补齐印刷与电子刊号，保留之前已经显示的发表来源。
  return {
    ...incoming,
    ...current,
    shortName: current.shortName ?? incoming.shortName ?? null,
    publisher: current.publisher ?? incoming.publisher ?? null,
    year: current.year ?? incoming.year ?? null,
    eventDate: current.eventDate ?? incoming.eventDate ?? null,
    eventStart: current.eventStart ?? incoming.eventStart ?? null,
    eventEnd: current.eventEnd ?? incoming.eventEnd ?? null,
    place: current.place ?? incoming.place ?? null,
    websiteUrl: current.websiteUrl ?? incoming.websiteUrl ?? null,
    proceedingsUrl: current.proceedingsUrl ?? incoming.proceedingsUrl ?? null,
    issns: [...new Set([...(current.issns ?? []), ...(incoming.issns ?? [])])],
  }
}
