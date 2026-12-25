import { ref } from 'vue'
import type { ConferenceSearchParams } from '@/api/interface/conference'
import type { JournalSearchParams } from '@/api/interface/journal'
import {
  paperPlatforms,
  paperSearchFields,
  type Paper,
  type PaperPlatform,
  type PaperSearchField,
} from '@/api/interface/paper'
import { MlStorage } from '@/utils/storage'

export type SearchEvent =
  | {
      type: 'topic'
      q: string
      journal?: JournalSearchParams
      conference?: ConferenceSearchParams
    }
  | { type: 'journal'; params: JournalSearchParams }
  | { type: 'conference'; params: ConferenceSearchParams }
  | { type: 'paper'; q: string; platform: PaperPlatform; field?: PaperSearchField }

interface HistoryEntry {
  key: string
  at: number
  search: SearchEvent
}

const historyKey = 'search-history-v1'
const savedKey = 'saved-papers-v1'

export function readSearchSetting(key: string) {
  try {
    return new MlStorage(localStorage).getItem(key)
  } catch {
    return null
  }
}

export function writeSearchSetting(key: string, value: string) {
  try {
    new MlStorage(localStorage).setItem(key, value)
    return true
  } catch {
    return false
  }
}

function readList<T>(key: string, isEntry: (value: unknown) => value is T): T[] {
  try {
    const value: unknown = JSON.parse(readSearchSetting(key) ?? '[]')
    return Array.isArray(value) ? value.filter(isEntry) : []
  } catch {
    // 浏览器禁用存储或旧值损坏时，仍可使用本次页面会话。
    return []
  }
}

function isHistoryEntry(value: unknown): value is HistoryEntry {
  const entry = value as Partial<HistoryEntry> | null
  if (typeof entry?.key !== 'string' || typeof entry.at !== 'number' || !entry.search) return false
  if (!Number.isFinite(new Date(entry.at).getTime())) return false
  const search = entry.search
  if (search.type === 'topic') return typeof search.q === 'string'
  if (search.type === 'paper') {
    return (
      typeof search.q === 'string' &&
      (search.platform === 'all' || Object.hasOwn(paperPlatforms, search.platform)) &&
      (search.field === undefined || Object.hasOwn(paperSearchFields, search.field))
    )
  }
  return (
    (search.type === 'journal' || search.type === 'conference') &&
    Boolean(search.params && typeof search.params === 'object')
  )
}

function isPaper(value: unknown): value is Paper {
  const paper = value as Partial<Paper> | null
  return (
    typeof paper?.id === 'string' &&
    typeof paper.title === 'string' &&
    typeof paper.url === 'string' &&
    Array.isArray(paper.authors) &&
    Array.isArray(paper.platforms)
  )
}

export function useSearchLibrary() {
  const history = ref(readList(historyKey, isHistoryEntry))
  const saved = ref(readList(savedKey, isPaper))
  const status = ref('')

  function record(search: SearchEvent) {
    // 筛选条件相同的请求保留最近一次，以便直接恢复查询。
    const key = JSON.stringify(search)
    history.value = [
      { key, at: Date.now(), search },
      ...history.value.filter(item => item.key !== key),
    ].slice(0, 30)
    if (!writeSearchSetting(historyKey, JSON.stringify(history.value)))
      status.value = '检索历史仅保留在当前页面。'
  }

  function clearHistory() {
    history.value = []
    const persisted = writeSearchSetting(historyKey, '[]')
    status.value = persisted ? '已清空检索历史。' : '已清空当前页面的检索历史。'
  }

  function toggleSaved(paper: Paper) {
    const exists = saved.value.some(item => item.id === paper.id)
    const entry = { ...paper }
    delete entry.matchedAuthor
    delete entry.matchRank
    saved.value = exists
      ? saved.value.filter(item => item.id !== paper.id)
      : [entry, ...saved.value]
    const persisted = writeSearchSetting(savedKey, JSON.stringify(saved.value))
    status.value = persisted
      ? exists
        ? '已取消收藏。'
        : '已收藏论文。'
      : '收藏变更仅保留在当前页面。'
  }

  return { history, saved, status, record, clearHistory, toggleSaved }
}
