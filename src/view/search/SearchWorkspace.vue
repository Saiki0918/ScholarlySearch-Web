<template>
  <div class="search-workspace" :data-theme="dark ? 'dark' : 'light'">
    <header class="masthead">
      <div class="page-width masthead-inner">
        <a class="brand" href="/" @click.prevent="expandedVenue = undefined">
          <span class="brand-mark"><IconGlyph name="library-big" /></span>
          <span>{{ appName }}</span>
        </a>
        <div class="top-actions">
          <button
            class="quiet-button"
            type="button"
            aria-label="检索历史"
            @click="overlay = { type: 'history' }">
            <IconGlyph name="history" />
            <span class="top-action-text">检索历史</span>
          </button>
          <button
            class="icon-button theme-toggle"
            type="button"
            aria-label="深色模式"
            :aria-pressed="dark"
            :title="dark ? '切换为浅色' : '切换为深色'"
            @click="toggleTheme">
            <IconGlyph :name="dark ? 'sun' : 'moon'" />
          </button>
        </div>
      </div>
    </header>

    <main class="page-width workspace">
      <section class="search-intro">
        <h1>
          期刊
          <span class="intro-connector">与</span>
          会议
        </h1>
        <form
          class="topic-form"
          role="search"
          aria-label="期刊与会议联合检索"
          @submit.prevent="submit">
          <label for="research-query">研究方向</label>
          <div class="topic-box">
            <IconGlyph class="topic-search-icon" name="search" />
            <input
              id="research-query"
              v-model="input"
              type="search"
              maxlength="512"
              autocomplete="off"
              placeholder="例如，自然语言处理"
              @input="clearEmpty" />
            <button class="topic-submit" type="submit">
              联合检索
              <IconGlyph name="arrow-right" />
            </button>
          </div>
          <div class="topic-suggestions" aria-label="示例检索词">
            <button
              v-for="example in examples"
              :key="example"
              type="button"
              :aria-pressed="example === activeKeyword"
              @click="useExample(example)">
              {{ example }}
            </button>
          </div>
        </form>
      </section>

      <div
        class="catalogs"
        :data-expanded="expandedVenue"
        :style="{ '--venue-rows': venueRowCount }">
        <JournalPanel
          ref="journalPanel"
          :expanded="expandedVenue === 'journal'"
          @toggle-expanded="toggleVenueCatalog('journal')"
          @detail="showJournal"
          @searched="record({ type: 'journal', params: $event })" />
        <ConferencePanel
          ref="conferencePanel"
          :expanded="expandedVenue === 'conference'"
          @toggle-expanded="toggleVenueCatalog('conference')"
          @detail="showConference"
          @searched="record({ type: 'conference', params: $event })" />
      </div>
      <p v-if="status" class="workspace-status" role="status">{{ status }}</p>
    </main>

    <SearchDialog
      v-if="overlay"
      :title="dialogTitle"
      :year="conferenceHeader?.year ?? null"
      :variant="overlay.type"
      @close="closeOverlay">
      <template #overline>
        <div v-if="overlay.type !== 'history'" class="dialog-overline">
          <IconGlyph :name="overlay.type === 'conference' ? 'calendar-days' : 'book-open-text'" />
          {{ overlay.type === 'journal' ? '期刊资料' : '会议日程' }}
        </div>
      </template>
      <template #title-meta>
        <div v-if="conferenceHeader" class="badge-set">
          <MetadataPill tone="accent">CCF {{ conferenceHeader.rating }}</MetadataPill>
          <MetadataPill tone="neutral">
            {{ fieldNames[conferenceHeader.field] ?? conferenceHeader.field }}
          </MetadataPill>
        </div>
      </template>
      <template #subtitle>
        <p v-if="journalShortName" class="dialog-subtitle">引用缩写 · {{ journalShortName }}</p>
        <p
          v-else-if="conferenceHeader && conferenceHeader.name !== dialogTitle"
          class="dialog-subtitle">
          {{ conferenceHeader.name }}
        </p>
      </template>
      <div v-if="overlay.type === 'history'" class="detail-content">
        <div v-if="history.length" class="history-bar">
          <span class="muted">最近 {{ history.length }} 条</span>
          <button class="text-button" type="button" @click="clearHistory">
            <IconGlyph name="trash" />
            清空历史
          </button>
        </div>
        <ul v-if="history.length" class="history-list">
          <li v-for="entry in history" :key="entry.key">
            <button class="history-row" type="button" @click="replay(entry.search)">
              <span>
                <strong>{{ historyLabel(entry.search) }}</strong>
                <small>{{ historyDescription(entry.search) }}</small>
              </span>
              <span class="history-time">
                {{ historyTime.format(entry.at) }}
                <IconGlyph name="arrow-right" />
              </span>
            </button>
          </li>
        </ul>
        <p v-else class="panel-message">暂无检索历史。</p>
      </div>
      <div v-else-if="detailsBusy" class="panel-message" role="status">
        <IconGlyph name="loader-circle" class="loading-icon" />
        正在读取资料…
      </div>
      <div v-else-if="detailsError" class="panel-message" role="status">
        <p>{{ detailsError }}</p>
        <button class="quiet-button" type="button" @click="loadVenueDetails(overlay)">
          <IconGlyph name="refresh-cw" />
          重试
        </button>
      </div>
      <JournalDetail v-else-if="journalData" :item="journalData" />
      <ConferenceDetail v-else-if="conferenceData" :item="conferenceData" />
      <template #footer>
        <a
          v-for="link in venueLinks"
          :key="link.label + link.url"
          :href="link.url"
          :class="link.primary ? 'apply-button' : 'detail-link'"
          target="_blank"
          rel="noopener noreferrer">
          {{ link.label }}
          <IconGlyph name="external-link" />
        </a>
      </template>
    </SearchDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef } from 'vue'
import type { ManageRequestOptions } from '@/api/http/manage'
import {
  getConferenceDetail,
  type ConferenceDetail as ConferenceRecord,
  type ConferenceListItem,
} from '@/api/interface/conference'
import {
  getJournalDetail,
  type JournalDetail as JournalRecord,
  type JournalListItem,
} from '@/api/interface/journal'
import ConferenceDetail from './ConferenceDetail.vue'
import ConferencePanel from './ConferencePanel.vue'
import IconGlyph from './IconGlyph.vue'
import JournalDetail from './JournalDetail.vue'
import JournalPanel from './JournalPanel.vue'
import MetadataPill from './MetadataPill.vue'
import SearchDialog from './SearchDialog.vue'
import { fieldNames, requestError, webUrl } from './presentation'
import {
  readSearchSetting,
  useSearchHistory,
  writeSearchSetting,
  type SearchEvent,
} from './searchHistory'
import './workspace.scss'
import './research-details.scss'

type VenueKind = 'journal' | 'conference'
type VenueOverlay =
  | { type: 'journal'; item: JournalListItem; year: number | null }
  | { type: 'conference'; item: ConferenceListItem }
type Overlay = { type: 'history' } | VenueOverlay

const appName = import.meta.env.VITE_APP_TITLE || 'ScholarSearch'
const { history, status, record, clearHistory } = useSearchHistory()
const journalPanel = ref<InstanceType<typeof JournalPanel> | null>(null)
const conferencePanel = ref<InstanceType<typeof ConferencePanel> | null>(null)
// 桌面两列共享结果行，空结果也保留一行用于提示。
const venueRowCount = computed(() =>
  Math.max(1, journalPanel.value?.itemCount ?? 0, conferencePanel.value?.itemCount ?? 0),
)
const expandedVenue = ref<VenueKind>()
const input = ref('')
const activeKeyword = ref('')
const examples = ['人工智能', '自然语言处理', '计算机视觉']
const overlay = shallowRef<Overlay | null>(null)
const detailsBusy = ref(false)
const detailsError = ref('')
const journalData = shallowRef<JournalRecord | null>(null)
const conferenceData = shallowRef<ConferenceRecord | null>(null)
let detailsRequest: AbortController | undefined
const dark = ref(readSearchSetting('search-theme') === 'dark')
const historyTime = new Intl.DateTimeFormat('zh-CN', {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

const conferenceHeader = computed(() =>
  overlay.value?.type === 'conference' ? (conferenceData.value ?? overlay.value.item) : null,
)
const journalShortName = computed(() => {
  if (overlay.value?.type !== 'journal') return ''
  const name = journalData.value?.shortName ?? overlay.value.item.shortName
  return name && name !== dialogTitle.value ? name : ''
})
const dialogTitle = computed(() => {
  const detail = overlay.value
  if (!detail) return ''
  if (detail.type === 'history') return '检索历史'
  if (detail.type === 'journal') return journalData.value?.name ?? detail.item.name
  const conference = conferenceHeader.value ?? detail.item
  const name = conference.shortName?.trim() || conference.name
  const suffix = ' ' + conference.year
  return name.endsWith(suffix) ? name : name + suffix
})

const venueLinks = computed(() => {
  const journal = journalData.value
  const conference = conferenceData.value
  if (journal) {
    return [
      { label: '期刊官网', url: webUrl(journal.websiteUrl), primary: true },
      { label: '投稿入口', url: webUrl(journal.submissionUrl) },
      { label: '近期论文', url: webUrl(journal.recentPapersUrl) },
      { label: 'LetPub', url: webUrl(journal.detailUrl) || webUrl(journal.sourceUrl) },
      {
        label: 'SCImago',
        url: journal.scimagoSourceId
          ? 'https://www.scimagojr.com/journalsearch.php?q=' +
            encodeURIComponent(journal.scimagoSourceId) +
            '&tip=sid'
          : '',
      },
      { label: 'JCR 来源', url: webUrl(journal.jcrPartitions[0]?.sourceUrl) },
      { label: 'CCF 目录', url: webUrl(journal.ccf[0]?.sourceUrl) },
    ].filter(link => link.url)
  }
  if (conference) {
    return [
      { label: '会议官网', url: webUrl(conference.websiteUrl), primary: true },
      ...conference.recentPapersLinks.map(link => ({
        label: link.label,
        url: webUrl(link.url),
        primary: false,
      })),
      { label: '日程来源', url: 'https://ccfddl.com/' },
      { label: '录用率来源', url: conference.acceptanceRate !== null ? 'https://ccfddl.top/' : '' },
    ].filter(link => link.url)
  }
  return []
})

function toggleTheme() {
  dark.value = !dark.value
  writeSearchSetting('search-theme', dark.value ? 'dark' : 'light')
}

function toggleVenueCatalog(kind: VenueKind) {
  expandedVenue.value = expandedVenue.value === kind ? undefined : kind
}

function runTopic(keyword: string): SearchEvent {
  // 联合检索回到总览，并保留各目录已经应用的筛选条件。
  expandedVenue.value = undefined
  input.value = keyword
  activeKeyword.value = keyword
  const journal = journalPanel.value?.searchTopic(keyword)
  const conference = conferencePanel.value?.searchTopic(keyword)
  return {
    type: 'topic',
    q: keyword,
    ...(journal ? { journal } : {}),
    ...(conference ? { conference } : {}),
  }
}

function submit() {
  const keyword = input.value.trim()
  const search = runTopic(keyword)
  if (keyword) record(search)
}

function useExample(example: string) {
  input.value = example
  submit()
}

function clearEmpty() {
  if (!input.value && activeKeyword.value) runTopic('')
}

function replay(search: SearchEvent) {
  closeOverlay()
  record(search)
  if (search.type === 'topic') {
    expandedVenue.value = undefined
    input.value = search.q
    activeKeyword.value = search.q
    if (search.journal) journalPanel.value?.restore(search.journal)
    else journalPanel.value?.searchTopic(search.q)
    if (search.conference) conferencePanel.value?.restore(search.conference)
    else conferencePanel.value?.searchTopic(search.q)
    return
  }
  const keyword = search.params.keyword ?? ''
  const changedTopic = activeKeyword.value !== keyword
  input.value = keyword
  activeKeyword.value = keyword
  expandedVenue.value = search.type
  if (search.type === 'journal') {
    journalPanel.value?.restore(search.params)
    if (changedTopic) conferencePanel.value?.searchTopic(keyword)
  } else {
    conferencePanel.value?.restore(search.params)
    if (changedTopic) journalPanel.value?.searchTopic(keyword)
  }
}

function historyLabel(search: SearchEvent) {
  if (search.type === 'topic') return search.q
  if (search.type === 'journal') {
    const { q, issn, minor, major, keyword } = search.params
    return q || issn || minor || major || keyword || '按条件筛选'
  }
  const { q, keyword, rating } = search.params
  return q || keyword || (rating ? 'CCF ' + rating : '按条件筛选')
}

function historyDescription(search: SearchEvent) {
  return { topic: '期刊与会议 · 联合检索', journal: '期刊筛选', conference: '会议筛选' }[
    search.type
  ]
}

function showJournal(item: JournalListItem, year: number | null) {
  const detail = { type: 'journal', item, year } as const
  overlay.value = detail
  void loadVenueDetails(detail)
}

function showConference(item: ConferenceListItem) {
  const detail = { type: 'conference', item } as const
  overlay.value = detail
  void loadVenueDetails(detail)
}

function clearDetailData() {
  detailsRequest?.abort()
  detailsRequest = undefined
  journalData.value = null
  conferenceData.value = null
  detailsBusy.value = false
  detailsError.value = ''
}

async function loadVenueDetails(detail: VenueOverlay) {
  // 关闭弹窗或改看其他记录时丢弃旧请求，避免详情串页。
  clearDetailData()
  const controller = new AbortController()
  detailsRequest = controller
  const options: ManageRequestOptions = { signal: controller.signal, skipErrorMessage: true }
  detailsBusy.value = true
  try {
    if (detail.type === 'journal') {
      const result = await getJournalDetail(detail.item.id, detail.year, options)
      if (!controller.signal.aborted) journalData.value = result
    } else {
      const result = await getConferenceDetail(detail.item.id, options)
      if (!controller.signal.aborted) conferenceData.value = result
    }
  } catch (error) {
    if (!controller.signal.aborted)
      detailsError.value = requestError(error, '读取资料失败，请重试。')
  } finally {
    if (!controller.signal.aborted) detailsBusy.value = false
  }
}

function closeOverlay() {
  clearDetailData()
  overlay.value = null
}

onBeforeUnmount(() => detailsRequest?.abort())
</script>
