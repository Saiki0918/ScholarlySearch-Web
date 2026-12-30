import { ref } from 'vue'
import type { ConferenceSearchParams } from '@/api/interface/conference'
import type { JournalSearchParams } from '@/api/interface/journal'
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

interface HistoryEntry {
  key: string
  at: number
  search: SearchEvent
}

// 两个版本可能共用浏览器地址，各自的历史记录使用独立键。
const historyKey = 'venue-search-history-v1'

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

function isHistoryEntry(value: unknown): value is HistoryEntry {
  const entry = value as Partial<HistoryEntry> | null
  if (typeof entry?.key !== 'string' || typeof entry.at !== 'number' || !entry.search) return false
  if (!Number.isFinite(new Date(entry.at).getTime())) return false
  const search = entry.search
  if (search.type === 'topic') return typeof search.q === 'string'
  return (
    (search.type === 'journal' || search.type === 'conference') &&
    Boolean(search.params && typeof search.params === 'object')
  )
}

function readHistory(): HistoryEntry[] {
  try {
    const value: unknown = JSON.parse(readSearchSetting(historyKey) ?? '[]')
    return Array.isArray(value) ? value.filter(isHistoryEntry) : []
  } catch {
    // 浏览器禁用存储或旧值损坏时，仍可在本次会话中记录检索。
    return []
  }
}

export function useSearchHistory() {
  const history = ref(readHistory())
  const status = ref('')

  function record(search: SearchEvent) {
    // 筛选条件相同的请求保留最近一次，以便恢复查询。
    const key = JSON.stringify(search)
    history.value = [
      { key, at: Date.now(), search },
      ...history.value.filter(item => item.key !== key),
    ].slice(0, 30)
    const persisted = writeSearchSetting(historyKey, JSON.stringify(history.value))
    status.value = persisted ? '' : '检索历史仅保留在当前页面。'
  }

  function clearHistory() {
    history.value = []
    const persisted = writeSearchSetting(historyKey, '[]')
    status.value = persisted ? '已清空检索历史。' : '已清空当前页面的检索历史。'
  }

  return { history, status, record, clearHistory }
}
