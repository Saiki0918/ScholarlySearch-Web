<template>
  <div class="search-workspace" :data-theme="dark ? 'dark' : 'light'">
    <header class="masthead">
      <div class="page-width masthead-inner">
        <a class="brand" href="/" @click.prevent="selectMode('venue')">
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
            class="quiet-button"
            type="button"
            :aria-label="saved.length ? '我的收藏，' + saved.length + ' 条' : '我的收藏'"
            @click="overlay = { type: 'saved' }">
            <IconGlyph name="bookmark" />
            <span class="top-action-text">我的收藏</span>
            <span v-if="saved.length" class="key-number">{{ saved.length }}</span>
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

    <main class="page-width workspace" :class="{ 'workspace--venue': mode === 'venue' }">
      <nav class="search-nav" aria-label="检索范围">
        <button type="button" :aria-pressed="mode === 'venue'" @click="selectMode('venue')">
          <IconGlyph name="library-big" />
          期刊与会议
        </button>
        <button type="button" :aria-pressed="mode === 'paper'" @click="selectMode('paper')">
          <IconGlyph name="file-text" />
          论文检索
        </button>
      </nav>
      <section class="search-intro">
        <h1 v-if="mode === 'venue'">
          期刊
          <span class="intro-connector">与</span>
          会议
        </h1>
        <h1 v-else>论文检索</h1>
        <form
          class="topic-form"
          role="search"
          :aria-label="mode === 'venue' ? '期刊与会议联合检索' : '论文检索'"
          @submit.prevent="submit">
          <label for="research-query">
            {{ mode === 'venue' ? '研究方向' : paperFieldSettings[paperField].label }}
          </label>
          <div class="topic-box">
            <div v-if="mode === 'paper'" class="select-control paper-field-control">
              <select v-model="paperField" class="paper-field-select" aria-label="检索字段">
                <option v-for="(text, field) in paperSearchFields" :key="field" :value="field">
                  {{ text }}
                </option>
              </select>
            </div>
            <IconGlyph v-else class="topic-search-icon" name="search" />
            <input
              id="research-query"
              v-model="input"
              type="search"
              maxlength="512"
              autocomplete="off"
              :required="mode === 'paper'"
              :placeholder="
                mode === 'venue' ? '例如，自然语言处理' : paperFieldSettings[paperField].placeholder
              "
              @input="clearEmpty" />
            <button class="topic-submit" type="submit">
              {{ mode === 'venue' ? '联合检索' : '搜索论文' }}
              <IconGlyph name="arrow-right" />
            </button>
          </div>
          <div class="topic-suggestions" aria-label="示例检索词">
            <button
              v-for="example in examples"
              :key="example"
              type="button"
              :aria-pressed="
                mode === 'venue'
                  ? example === venueKeyword
                  : paperField === activePaperField && example === paperKeyword
              "
              @click="useExample(example)">
              {{ example }}
            </button>
          </div>
        </form>
      </section>

      <div v-show="mode === 'venue'">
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
      </div>
      <PaperResults
        v-show="mode === 'paper'"
        ref="paperResults"
        :platform="paperPlatform"
        :saved-ids="savedIds"
        @platform="changePlatform"
        @detail="showPaper"
        @save="toggleSaved"
        @venue="showPaperVenue" />
      <p v-if="status" class="workspace-status" role="status">{{ status }}</p>
    </main>

    <SearchDialog
      v-if="overlay"
      :title="dialogTitle"
      :year="dialogYear"
      :variant="dialogVariant"
      :view-key="dialogViewKey"
      :back="Boolean(returnPaper)"
      @close="closeOverlay"
      @back="backToPaper">
      <template #overline>
        <div
          v-if="overlay.type === 'paper'"
          class="dialog-overline paper-tags"
          :data-kind="overlay.item.kind">
          <MetadataPill tone="accent">
            <IconGlyph name="tag" />
            {{ paperKindLabels[overlay.item.kind] }}
          </MetadataPill>
          <MetadataPill v-if="overlay.item.isOpenAccess" tone="success">开放获取</MetadataPill>
        </div>
        <div v-else-if="dialogVariant !== 'library'" class="dialog-overline">
          <IconGlyph
            :name="
              dialogVariant === 'conference'
                ? 'calendar-days'
                : dialogVariant === 'journal'
                  ? 'book-open-text'
                  : 'file-text'
            " />
          {{
            dialogVariant === 'journal'
              ? '期刊资料'
              : dialogVariant === 'conference'
                ? '会议日程'
                : '发表来源'
          }}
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
        <p
          v-else-if="sourceVenue?.kind === 'conference' && sourceVenue.name !== dialogTitle"
          class="dialog-subtitle">
          {{ sourceVenue.name }}
        </p>
        <div
          v-else-if="overlay.type === 'paper' && overlay.item.authors.length"
          class="dialog-authors">
          <span>{{ overlay.item.authors.slice(0, 4).join(' · ') }}</span>
          <details v-if="overlay.item.authors.length > 4" class="author-expander">
            <summary>
              <IconGlyph name="chevron-down" class="disclosure-icon" />
              全部作者（{{ overlay.item.authors.length }}）
            </summary>
            <p>{{ overlay.item.authors.join('、') }}</p>
          </details>
        </div>
      </template>
      <div v-if="overlay.type === 'history'" class="detail-content">
        <div v-if="history.length" class="library-bar">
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
      <div v-else-if="overlay.type === 'saved'" class="detail-content catalog--paper">
        <ul v-if="saved.length" class="result-card-list paper-rows">
          <li v-for="paper in saved" :key="paper.id">
            <PaperRow
              :paper="paper"
              :saved="true"
              @detail="showPaper"
              @save="toggleSaved"
              @venue="showPaperVenue" />
          </li>
        </ul>
        <p v-else class="panel-message">暂无收藏，可以在论文结果或详情中收藏论文。</p>
      </div>
      <PaperDetail
        v-else-if="overlay.type === 'paper'"
        ref="paperDetail"
        :key="overlay.item.id"
        :paper="overlay.item"
        @venue="showPaperVenue" />
      <div v-else-if="detailsBusy" class="panel-message" role="status">
        <IconGlyph name="loader-circle" class="loading-icon" />
        正在读取资料…
      </div>
      <div v-else-if="detailsError" class="panel-message" role="status">
        <p>{{ detailsError }}</p>
        <button class="quiet-button" type="button" @click="retryDetails">
          <IconGlyph name="refresh-cw" />
          重试
        </button>
      </div>
      <JournalDetail v-else-if="journalData" :item="journalData" />
      <ConferenceDetail
        v-else-if="conferenceData || sourceVenue?.kind === 'conference'"
        :item="conferenceData"
        :publication="sourceVenue"
        :program="publicationData?.publishedProgram ?? null">
        <template #related>
          <button
            v-if="publicationData?.relatedEdition"
            class="publication-card"
            type="button"
            @click="showRelatedEdition(publicationData.relatedEdition)">
            <span class="publication-icon"><IconGlyph name="calendar-days" /></span>
            <span class="publication-main">
              <span class="publication-label">同系列会议</span>
              <strong>
                {{ publicationData.relatedEdition.shortName }}
                {{ publicationData.relatedEdition.year }}
              </strong>
            </span>
            <IconGlyph name="chevron-right" class="publication-arrow" />
          </button>
        </template>
      </ConferenceDetail>
      <div v-else-if="overlay.type === 'publication'" class="detail-content publication-detail">
        <template v-if="sourceVenue">
          <dl v-if="sourceVenue.publisher" class="source-facts">
            <div>
              <dt>出版商：</dt>
              <dd>{{ sourceVenue.publisher }}</dd>
            </div>
          </dl>
          <div v-if="sourceVenue.issns?.length" class="badge-set">
            <MetadataPill v-for="issn in sourceVenue.issns" :key="issn" tone="neutral">
              ISSN {{ issn }}
            </MetadataPill>
          </div>
          <p class="muted">本地目录暂无可确认的期刊记录。</p>
        </template>
        <p v-else class="muted">论文索引暂无可确认的期刊或会议资料。</p>
      </div>
      <template #footer>
        <template v-if="overlay.type === 'paper'">
          <a
            v-if="webUrl(overlay.item.pdfUrl)"
            :href="webUrl(overlay.item.pdfUrl)"
            class="apply-button"
            target="_blank"
            rel="noopener noreferrer">
            阅读 PDF
            <IconGlyph name="external-link" />
          </a>
          <a
            v-if="webUrl(overlay.item.url)"
            :href="webUrl(overlay.item.url)"
            :class="overlay.item.pdfUrl ? 'detail-link' : 'apply-button'"
            target="_blank"
            rel="noopener noreferrer">
            打开原文
            <IconGlyph name="external-link" />
          </a>
          <button class="detail-link" type="button" @click="paperDetail?.exportRis()">
            <IconGlyph name="download" />
            导出 RIS
          </button>
          <button
            class="detail-link"
            type="button"
            :aria-pressed="savedIds.has(overlay.item.id)"
            @click="toggleSaved(overlay.item)">
            <IconGlyph :name="savedIds.has(overlay.item.id) ? 'bookmark-check' : 'bookmark'" />
            {{ savedIds.has(overlay.item.id) ? '取消收藏' : '收藏论文' }}
          </button>
        </template>
        <template v-else>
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
import {
  getPaperVenue,
  paperPlatforms,
  paperSearchFields,
  type Paper,
  type PaperPlatform,
  type PaperSearchField,
  type PaperVenueResult,
} from '@/api/interface/paper'
import ConferenceDetail from './ConferenceDetail.vue'
import ConferencePanel from './ConferencePanel.vue'
import IconGlyph from './IconGlyph.vue'
import JournalDetail from './JournalDetail.vue'
import JournalPanel from './JournalPanel.vue'
import MetadataPill from './MetadataPill.vue'
import PaperDetail from './PaperDetail.vue'
import PaperResults from './PaperResults.vue'
import PaperRow from './PaperRow.vue'
import SearchDialog from './SearchDialog.vue'
import { paperVenue, paperVenueLookup, paperVenueTitle } from './paperPublication'
import { fieldNames, paperKindLabels, requestError, webUrl } from './presentation'
import {
  readSearchSetting,
  useSearchLibrary,
  writeSearchSetting,
  type SearchEvent,
} from './searchLibrary'
import './workspace.scss'
import './research-details.scss'

type Mode = 'venue' | 'paper'
type ConferenceHeading = Pick<
  ConferenceRecord,
  'id' | 'name' | 'shortName' | 'year' | 'rating' | 'field'
>
type VenueOverlay =
  | { type: 'journal'; item: JournalListItem; year: number | null }
  | { type: 'conference'; item: ConferenceHeading }
  | { type: 'publication'; paper: Paper }
type Overlay =
  | { type: 'history' }
  | { type: 'saved' }
  | { type: 'paper'; item: Paper }
  | VenueOverlay

const appName = import.meta.env.VITE_APP_TITLE || 'ScholarSearch'
const { history, saved, status, record, clearHistory, toggleSaved } = useSearchLibrary()
const savedIds = computed(() => new Set(saved.value.map(item => item.id)))
const journalPanel = ref<InstanceType<typeof JournalPanel> | null>(null)
const conferencePanel = ref<InstanceType<typeof ConferencePanel> | null>(null)
// 两列的共享网格只分配实际存在的结果行，空结果也保留一行用于提示。
const venueRowCount = computed(() =>
  Math.max(1, journalPanel.value?.itemCount ?? 0, conferencePanel.value?.itemCount ?? 0),
)
const paperResults = ref<InstanceType<typeof PaperResults> | null>(null)
const paperDetail = ref<InstanceType<typeof PaperDetail> | null>(null)
const mode = ref<Mode>('venue')
const expandedVenue = ref<'journal' | 'conference'>()
const venueInput = ref('')
const paperInput = ref('')
const venueKeyword = ref('')
const paperKeyword = ref('')
const paperPlatform = ref<PaperPlatform>('all')
const paperField = ref<PaperSearchField>('keyword')
const activePaperField = ref<PaperSearchField>('keyword')
const overlay = shallowRef<Overlay | null>(null)
const returnPaper = shallowRef<Paper | null>(null)
const detailsBusy = ref(false)
const detailsError = ref('')
const journalData = shallowRef<JournalRecord | null>(null)
const conferenceData = shallowRef<ConferenceRecord | null>(null)
const publicationData = shallowRef<PaperVenueResult | null>(null)
let detailsRequest: AbortController | undefined
const dark = ref(readSearchSetting('search-theme') === 'dark')
const historyTime = new Intl.DateTimeFormat('zh-CN', {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})
const input = computed({
  get: () => (mode.value === 'venue' ? venueInput.value : paperInput.value),
  set: value => {
    ;(mode.value === 'venue' ? venueInput : paperInput).value = value
  },
})
const paperFieldSettings = {
  keyword: {
    label: '论文关键词',
    placeholder: '输入研究主题或术语',
    examples: ['machine learning', 'large language models', 'graph neural networks'],
  },
  author: { label: '作者姓名', placeholder: '输入作者姓名', examples: ['Michael Reusens'] },
  title: {
    label: '论文标题',
    placeholder: '输入完整标题或其中一部分',
    examples: ['Attention Is All You Need'],
  },
} satisfies Record<PaperSearchField, { label: string; placeholder: string; examples: string[] }>

const examples = computed(() =>
  mode.value === 'venue'
    ? ['人工智能', '自然语言处理', '计算机视觉']
    : paperFieldSettings[paperField.value].examples,
)

const sourceVenue = computed(
  () =>
    publicationData.value?.venue ??
    (overlay.value?.type === 'publication' ? paperVenue(overlay.value.paper) : null),
)
const conferenceHeader = computed<ConferenceHeading | null>(
  () => conferenceData.value ?? (overlay.value?.type === 'conference' ? overlay.value.item : null),
)
const dialogYear = computed(
  () =>
    conferenceHeader.value?.year ??
    (sourceVenue.value?.kind === 'conference' ? (sourceVenue.value.year ?? null) : null),
)
const journalShortName = computed(() => {
  const name =
    journalData.value?.shortName ??
    (overlay.value?.type === 'journal'
      ? overlay.value.item.shortName
      : sourceVenue.value?.shortName)
  return dialogVariant.value === 'journal' && name && name !== dialogTitle.value ? name : ''
})
const dialogVariant = computed(() => {
  const type = overlay.value?.type
  if (type === 'history' || type === 'saved' || !type) return 'library'
  return type === 'publication' ? (sourceVenue.value?.kind ?? 'paper') : type
})
const dialogViewKey = computed(() => {
  const current = overlay.value
  if (!current) return ''
  if (current.type === 'journal' || current.type === 'conference' || current.type === 'paper') {
    return current.type + '-' + current.item.id
  }
  return current.type === 'publication' ? current.type + '-' + current.paper.id : current.type
})
const dialogTitle = computed(() => {
  const detail = overlay.value
  if (!detail) return ''
  if (detail.type === 'history') return '检索历史'
  if (detail.type === 'saved') return '我的收藏'
  if (journalData.value) return journalData.value.name
  if (conferenceHeader.value) {
    const name = conferenceHeader.value.shortName.trim() || conferenceHeader.value.name
    const suffix = ' ' + conferenceHeader.value.year
    return name.endsWith(suffix) ? name : name + suffix
  }
  if (detail.type === 'publication')
    return sourceVenue.value ? paperVenueTitle(sourceVenue.value) : '发表来源'
  if (detail.type === 'journal' || detail.type === 'conference') return detail.item.name
  return detail.item.title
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
  const venue = sourceVenue.value
  const program = publicationData.value?.publishedProgram
  return [
    {
      label: venue?.kind === 'conference' ? '会议官网' : '期刊官网',
      url: webUrl(venue?.websiteUrl),
      primary: true,
    },
    { label: '主办方日程', url: webUrl(program?.programUrl) },
    { label: '投稿日期来源', url: webUrl(program?.sourceUrl) },
    { label: '会议录', url: webUrl(venue?.proceedingsUrl) },
  ].filter(link => link.url)
})

function selectMode(next: Mode) {
  mode.value = next
}

function toggleTheme() {
  dark.value = !dark.value
  writeSearchSetting('search-theme', dark.value ? 'dark' : 'light')
}

function toggleVenueCatalog(kind: 'journal' | 'conference') {
  expandedVenue.value = expandedVenue.value === kind ? undefined : kind
}

function runTopic(keyword: string): SearchEvent {
  // 联合检索展示两类结果，各目录保留原本应用的筛选条件。
  expandedVenue.value = undefined
  venueInput.value = keyword
  venueKeyword.value = keyword
  const journal = journalPanel.value?.searchTopic(keyword)
  const conference = conferencePanel.value?.searchTopic(keyword)
  return {
    type: 'topic',
    q: keyword,
    ...(journal ? { journal } : {}),
    ...(conference ? { conference } : {}),
  }
}

function runPaper(keyword: string, platform: PaperPlatform, field: PaperSearchField) {
  paperKeyword.value = keyword
  paperPlatform.value = platform
  activePaperField.value = field
  paperResults.value?.search(keyword, platform, field)
}

function submit() {
  const value = input.value.trim()
  input.value = value
  if (mode.value === 'venue') {
    const search = runTopic(value)
    if (value) record(search)
  } else if (value) {
    runPaper(value, paperPlatform.value, paperField.value)
    record({ type: 'paper', q: value, platform: paperPlatform.value, field: paperField.value })
  } else {
    clearEmpty()
  }
}

function useExample(example: string) {
  input.value = example
  submit()
}

function clearEmpty() {
  // 原生搜索框清空后，目录回到浏览状态，论文回到检索前状态。
  if (input.value) return
  if (mode.value === 'venue' && venueKeyword.value) runTopic('')
  if (mode.value === 'paper' && paperKeyword.value) {
    paperKeyword.value = ''
    paperResults.value?.clear()
  }
}

function changePlatform(platform: PaperPlatform) {
  paperPlatform.value = platform
  if (paperKeyword.value) {
    runPaper(paperKeyword.value, platform, activePaperField.value)
    record({ type: 'paper', q: paperKeyword.value, platform, field: activePaperField.value })
  }
}

function replay(search: SearchEvent) {
  overlay.value = null
  record(search)
  if (search.type === 'paper') {
    selectMode('paper')
    paperInput.value = search.q
    // 旧检索记录没有字段，沿用原先的通用关键词检索。
    paperField.value = search.field ?? 'keyword'
    runPaper(search.q, search.platform, paperField.value)
    return
  }
  selectMode('venue')
  expandedVenue.value = undefined
  if (search.type === 'topic') {
    venueInput.value = search.q
    venueKeyword.value = search.q
    if (search.journal) journalPanel.value?.restore(search.journal)
    else journalPanel.value?.searchTopic(search.q)
    if (search.conference) conferencePanel.value?.restore(search.conference)
    else conferencePanel.value?.searchTopic(search.q)
    return
  }
  const keyword = search.params.keyword ?? ''
  const changedTopic = venueKeyword.value !== keyword
  venueInput.value = keyword
  venueKeyword.value = keyword
  if (search.type === 'journal') {
    journalPanel.value?.restore(search.params)
    if (changedTopic) conferencePanel.value?.searchTopic(keyword)
  } else {
    conferencePanel.value?.restore(search.params)
    if (changedTopic) journalPanel.value?.searchTopic(keyword)
  }
}

function historyLabel(search: SearchEvent) {
  if ('q' in search) return search.q
  if (search.type === 'journal') {
    return (
      search.params.q ||
      search.params.issn ||
      search.params.minor ||
      search.params.major ||
      search.params.keyword ||
      '按条件筛选'
    )
  }
  return (
    search.params.q ||
    search.params.keyword ||
    (search.params.rating ? 'CCF ' + search.params.rating : '按条件筛选')
  )
}

function historyDescription(search: SearchEvent) {
  if (search.type === 'topic') return '期刊与会议 · 联合检索'
  if (search.type === 'journal') return '期刊筛选'
  if (search.type === 'conference') return '会议筛选'
  const platform = search.platform === 'all' ? '全部平台' : paperPlatforms[search.platform]
  return '论文检索 · ' + paperSearchFields[search.field ?? 'keyword'] + ' · ' + platform
}

function showJournal(item: JournalListItem, year: number | null) {
  showVenue({ type: 'journal', item, year })
}

function showConference(item: ConferenceListItem) {
  showVenue({ type: 'conference', item })
}

function showPaper(item: Paper) {
  clearDetailData()
  returnPaper.value = null
  overlay.value = { type: 'paper', item }
}

function showPaperVenue(paper: Paper) {
  showVenue({ type: 'publication', paper }, paper)
}

function showRelatedEdition(item: ConferenceHeading) {
  showVenue({ type: 'conference', item }, returnPaper.value)
}

function showVenue(detail: VenueOverlay, paper: Paper | null = null) {
  returnPaper.value = paper
  overlay.value = detail
  void loadVenueDetails(detail)
}

function clearDetailData() {
  detailsRequest?.abort()
  journalData.value = null
  conferenceData.value = null
  publicationData.value = null
  detailsBusy.value = false
  detailsError.value = ''
}

async function loadVenueDetails(detail: VenueOverlay) {
  clearDetailData()
  const controller = new AbortController()
  detailsRequest = controller
  const options: ManageRequestOptions = { signal: controller.signal, skipErrorMessage: true }
  detailsBusy.value = true
  try {
    // 目录详情和论文来源共用同一组视图，关闭或返回时丢弃旧请求。
    if (detail.type === 'journal') {
      const result = await getJournalDetail(detail.item.id, detail.year, options)
      if (!controller.signal.aborted) journalData.value = result
    } else if (detail.type === 'conference') {
      const result = await getConferenceDetail(detail.item.id, options)
      if (!controller.signal.aborted) conferenceData.value = result
    } else {
      const params = paperVenueLookup(detail.paper)
      if (!params) return
      const result = await getPaperVenue(params, options)
      if (!controller.signal.aborted) {
        publicationData.value = result
        journalData.value = result.journal
        conferenceData.value = result.conference
      }
    }
  } catch (error) {
    if (!controller.signal.aborted)
      detailsError.value = requestError(error, '读取资料失败，请重试。')
  } finally {
    if (!controller.signal.aborted) detailsBusy.value = false
  }
}

function retryDetails() {
  const detail = overlay.value
  if (
    detail?.type === 'journal' ||
    detail?.type === 'conference' ||
    detail?.type === 'publication'
  ) {
    void loadVenueDetails(detail)
  }
}

function closeOverlay() {
  clearDetailData()
  returnPaper.value = null
  overlay.value = null
}

function backToPaper() {
  const paper = returnPaper.value
  if (paper) showPaper(paper)
}

onBeforeUnmount(() => detailsRequest?.abort())
</script>
