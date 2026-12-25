<template>
  <section class="catalog catalog--paper" aria-labelledby="paper-heading">
    <header class="catalog-header">
      <div class="catalog-heading">
        <span class="catalog-icon"><IconGlyph name="file-text" /></span>
        <h2 id="paper-heading" ref="heading" tabindex="-1">论文结果</h2>
        <p v-if="query" class="catalog-count" role="status">
          {{ paperSearchFields[query.field] }}检索 · 本页 {{ visible.length }} 篇
        </p>
      </div>
    </header>
    <div class="paper-filters">
      <label class="field select-control">
        <span>检索平台</span>
        <select :value="platform" @change="selectPlatform">
          <option value="all">全部平台</option>
          <option v-for="(text, value) in paperPlatforms" :key="value" :value="value">
            {{ text }}
          </option>
        </select>
      </label>
      <label class="field select-control">
        <span>文献类型</span>
        <select v-model="kind" :disabled="busy">
          <option value="all">全部类型</option>
          <option v-for="(text, value) in paperKindLabels" :key="value" :value="value">
            {{ text }}
          </option>
        </select>
      </label>
      <label class="field select-control">
        <span>访问方式</span>
        <select v-model="access" :disabled="busy">
          <option value="all">全部</option>
          <option value="open">开放获取</option>
          <option value="pdf">有 PDF</option>
          <option value="detail">仅题录</option>
        </select>
      </label>
      <button
        v-if="kind !== 'all' || access !== 'all'"
        class="text-button"
        type="button"
        :disabled="busy"
        @click="clearFilters">
        <IconGlyph name="x" />
        清除筛选
      </button>
    </div>
    <div class="paper-result-list" :aria-busy="busy">
      <p v-if="!query" class="panel-message paper-empty">
        输入题目、作者或关键词，检索多个论文索引。
      </p>
      <template v-else>
        <div v-if="failedNames.length" class="source-message" role="status">
          <p>{{ failedNames.join('、') }} 暂未返回结果。</p>
          <button class="quiet-button" type="button" :disabled="busy" @click="retrySources">
            <IconGlyph name="refresh-cw" />
            重试这些平台
          </button>
        </div>
        <ul v-if="visible.length" class="result-card-list paper-rows">
          <li v-for="paper in visible" :key="paper.id">
            <PaperRow
              :paper="paper"
              :saved="savedIds.has(paper.id)"
              @detail="emit('detail', $event)"
              @save="emit('save', $event)"
              @venue="emit('venue', $event)" />
          </li>
        </ul>
        <p v-if="busy" class="panel-message" role="status">
          <IconGlyph name="loader-circle" class="loading-icon" />
          {{ operation === 'next' ? '正在读取下一页…' : '正在查询论文索引…' }}
        </p>
        <div v-else-if="error" class="panel-message" role="status">
          <p>{{ error }}</p>
          <button class="quiet-button" type="button" @click="retryLast">
            <IconGlyph name="refresh-cw" />
            重试
          </button>
        </div>
        <p v-else-if="!visible.length" class="panel-message" role="status">
          {{ canNext ? '本页暂无符合条件的论文，可查看下一页。' : '暂无符合条件的论文。' }}
        </p>
      </template>
    </div>
    <footer v-if="query" class="catalog-footer">
      <p v-if="pageHint" role="status">{{ pageHint }}</p>
      <span v-else></span>
      <nav class="pagination paper-pagination" aria-label="论文分页">
        <span aria-current="page">第 {{ page }} 页</span>
        <button type="button" class="apply-button" :disabled="busy || !canNext" @click="nextPage">
          下一页
          <IconGlyph name="chevron-right" />
        </button>
      </nav>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, shallowRef, watch } from 'vue'
import {
  paperPlatforms,
  paperSearchFields,
  searchPapers,
  type Paper,
  type PaperKind,
  type PaperPlatform,
  type PaperPositions,
  type PaperSearchField,
  type PaperSource,
} from '@/api/interface/paper'
import IconGlyph from './IconGlyph.vue'
import { paperKindLabels, requestError } from './presentation'
import PaperRow from './PaperRow.vue'
import { mergePaperVenues } from './paperPublication'

defineProps<{ platform: PaperPlatform; savedIds: ReadonlySet<string> }>()
const emit = defineEmits<{
  platform: [platform: PaperPlatform]
  detail: [paper: Paper]
  save: [paper: Paper]
  venue: [paper: Paper]
}>()

type Operation = 'first' | 'next' | 'sources'

const displaySize = 10
const query = shallowRef<{ q: string; platform: PaperPlatform; field: PaperSearchField } | null>(
  null,
)
const heading = ref<HTMLElement | null>(null)
const items = shallowRef(new Map<string, Paper>())
const page = ref(1)
const pageIds = shallowRef<string[]>([])
const previousIds = shallowRef(new Set<string>())
const nextPositions = shallowRef<PaperPositions>({})
const failedPositions = shallowRef<PaperPositions>({})
const kind = ref<PaperKind | 'all'>('all')
const access = ref<'all' | 'open' | 'pdf' | 'detail'>('all')
const busy = ref(false)
const error = ref('')
const pageHint = ref('')
const operation = ref<Operation>('first')
let active: AbortController | undefined

const canFetch = computed(() => Object.keys(nextPositions.value).length > 0)
const failedNames = computed(() =>
  Object.keys(failedPositions.value).map(name => paperPlatforms[name as PaperSource]),
)
const eligible = computed(() =>
  [...items.value.values()]
    .filter(paper => {
      if (kind.value !== 'all' && kind.value !== paper.kind) return false
      if (access.value === 'open') return paper.isOpenAccess
      if (access.value === 'pdf') return Boolean(paper.pdfUrl)
      if (access.value === 'detail') return !paper.isOpenAccess && !paper.pdfUrl
      return true
    })
    .sort((left, right) => (right.matchRank ?? 0) - (left.matchRank ?? 0)),
)
const visible = computed(() => pageIds.value.flatMap(id => items.value.get(id) ?? []))
const remaining = computed(() => {
  const shown = new Set(pageIds.value)
  return eligible.value.filter(paper => !previousIds.value.has(paper.id) && !shown.has(paper.id))
})
const canNext = computed(() => remaining.value.length > 0 || canFetch.value)

watch([kind, access], () => {
  resetPage()
  fillPage()
})

function selectPlatform(event: Event) {
  emit('platform', (event.target as HTMLSelectElement).value as PaperPlatform)
}

function search(q: string, platform: PaperPlatform, field: PaperSearchField) {
  clear()
  query.value = { q, platform, field }
  void firstPage()
}

function clear() {
  active?.abort()
  query.value = null
  items.value = new Map()
  nextPositions.value = {}
  failedPositions.value = {}
  error.value = ''
  busy.value = false
  resetPage()
}

function clearFilters() {
  kind.value = 'all'
  access.value = 'all'
}

function mergeItems(incoming: Paper[]) {
  const byId = new Map(items.value)
  for (const paper of incoming) {
    const existing = byId.get(paper.id)
    const betterMatch = (paper.matchRank ?? 0) > (existing?.matchRank ?? 0)
    // 同一 DOI 来自多个索引时保留最明确的匹配和已有的题录信息。
    byId.set(
      paper.id,
      existing
        ? {
            ...existing,
            platforms: [...new Set([...existing.platforms, ...paper.platforms])],
            title: betterMatch ? paper.title : existing.title,
            kind: existing.kind === 'other' ? paper.kind : existing.kind,
            year: existing.year ?? paper.year,
            authors: betterMatch || !existing.authors.length ? paper.authors : existing.authors,
            source: existing.source ?? paper.source,
            abstract: existing.abstract ?? paper.abstract,
            citationCount: existing.citationCount ?? paper.citationCount,
            isOpenAccess: existing.isOpenAccess || paper.isOpenAccess,
            pdfUrl:
              paper.isOpenAccess && paper.pdfUrl ? paper.pdfUrl : (existing.pdfUrl ?? paper.pdfUrl),
            venue: mergePaperVenues(existing.venue, paper.venue),
            publishedDoi: existing.publishedDoi ?? paper.publishedDoi ?? null,
            publicationReference:
              existing.publicationReference ?? paper.publicationReference ?? null,
            matchRank: Math.max(existing.matchRank ?? 0, paper.matchRank ?? 0),
            matchedAuthor: betterMatch
              ? (paper.matchedAuthor ?? null)
              : (existing.matchedAuthor ?? paper.matchedAuthor ?? null),
          }
        : paper,
    )
  }
  items.value = byId
}

async function load(action: Operation, positions?: PaperPositions): Promise<boolean> {
  if (!query.value) return false
  active?.abort()
  const controller = new AbortController()
  active = controller
  operation.value = action
  busy.value = true
  error.value = ''
  pageHint.value = ''
  try {
    const result = await searchPapers(
      { ...query.value, pageSize: displaySize, ...(positions ? { positions } : {}) },
      { signal: controller.signal, skipErrorMessage: true },
    )
    if (controller.signal.aborted) return false
    const next = { ...nextPositions.value }
    const failed = { ...failedPositions.value }
    // 重试只替换本次请求的平台位置，其余来源可从原先的位置继续。
    for (const name of Object.keys(positions ?? {}) as PaperSource[]) {
      delete next[name]
      delete failed[name]
    }
    nextPositions.value = { ...next, ...result.nextPositions }
    failedPositions.value = { ...failed, ...result.failedPositions }
    mergeItems(result.items)
    return true
  } catch (cause) {
    if (!controller.signal.aborted)
      error.value = requestError(cause, '无法连接论文检索服务，请重试。')
    return false
  } finally {
    if (!controller.signal.aborted) busy.value = false
  }
}

function resetPage() {
  page.value = 1
  pageIds.value = []
  previousIds.value = new Set()
  pageHint.value = ''
}

function fillPage() {
  pageIds.value = eligible.value
    .filter(paper => !previousIds.value.has(paper.id))
    .slice(0, displaySize)
    .map(paper => paper.id)
}

async function firstPage() {
  if (await load('first')) fillPage()
}

async function retrySources() {
  if (!Object.keys(failedPositions.value).length) return
  if (await load('sources', failedPositions.value)) fillPage()
}

async function nextPage() {
  if (busy.value || !canNext.value) return
  if (!remaining.value.length && canFetch.value && !(await load('next', nextPositions.value)))
    return

  const next = remaining.value.slice(0, displaySize)
  if (!next.length) {
    pageHint.value = '暂未找到下一页的符合条件论文。'
    return
  }
  // 只替换当前页，已看过的 DOI 即使在其他索引后续命中也不会重复出现。
  error.value = ''
  pageHint.value = ''
  previousIds.value = new Set([...previousIds.value, ...pageIds.value])
  pageIds.value = next.map(paper => paper.id)
  page.value += 1
  await nextTick()
  heading.value?.focus({ preventScroll: true })
  heading.value?.scrollIntoView({ block: 'start' })
}

function retryLast() {
  if (operation.value === 'next') void nextPage()
  else if (operation.value === 'sources') void retrySources()
  else void firstPage()
}

onBeforeUnmount(() => active?.abort())
defineExpose({ search, clear })
</script>
