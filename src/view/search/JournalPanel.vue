<template>
  <VenueResultPanel
    kind="journal"
    :expanded="expanded"
    :busy="busy"
    :error="error"
    :total="result?.total ?? null"
    :page="result?.page ?? 1"
    :pages="result ? Math.ceil(result.total / result.pageSize) : 0"
    :note="result?.jcrYear ? 'JCR ' + result.jcrYear + ' 年度' : ''"
    @retry="retry"
    @toggle-expanded="emit('toggleExpanded')"
    @page="find">
    <template #sort>
      <label class="sort-field select-control">
        <span>排序</span>
        <select v-model="sort" aria-label="期刊排序" @change="find()">
          <option value="">{{ keyword ? '相关性' : '影响因子降序' }}</option>
          <option v-if="keyword" value="if">影响因子降序</option>
          <option value="name">刊名 A–Z</option>
        </select>
      </label>
    </template>
    <template #filters>
      <form class="catalog-form" aria-label="期刊筛选" @submit.prevent="apply">
        <div class="filter-row">
          <label class="field field--grow">
            <span>刊名</span>
            <input v-model="draft.q" type="search" placeholder="期刊全名或简称" maxlength="512" />
          </label>
          <label class="field select-control">
            <span>JCR 分区</span>
            <select v-model="draft.jcrQuartile">
              <option value="">不限</option>
              <option v-for="value in quartiles" :key="value" :value="value">{{ value }}</option>
              <option value="missing">暂无分区</option>
            </select>
          </label>
        </div>
        <details class="extra-settings">
          <summary>
            <IconGlyph name="chevron-down" class="disclosure-icon" />
            更多筛选
          </summary>
          <div class="extra-fields">
            <label class="field">
              <span>ISSN</span>
              <input v-model="draft.issn" placeholder="0000-0000" maxlength="32" />
            </label>
            <label class="field select-control">
              <span>LetPub 大类</span>
              <select v-model="draft.major" @change="changeMajor">
                <option value="">不限</option>
                <option v-for="item in majors" :key="item.name" :value="item.name">
                  {{ item.name }}（{{ item.count }}）
                </option>
              </select>
            </label>
            <label class="field select-control">
              <span>LetPub 小类</span>
              <select v-model="draft.minor" :disabled="!draft.major || !minors.length">
                <option value="">{{ draft.major ? '不限' : '先选大类' }}</option>
                <option v-for="item in minors" :key="item.name" :value="item.name">
                  {{ item.name }}（{{ item.count }}）
                </option>
              </select>
            </label>
            <fieldset class="field field--range">
              <legend>影响因子范围</legend>
              <div>
                <input
                  v-model="draft.minIf"
                  type="number"
                  min="0"
                  max="999999999.999"
                  step=".001"
                  placeholder="最低"
                  aria-label="影响因子下限" />
                <span aria-hidden="true">至</span>
                <input
                  v-model="draft.maxIf"
                  type="number"
                  min="0"
                  max="999999999.999"
                  step=".001"
                  placeholder="最高"
                  aria-label="影响因子上限" />
              </div>
            </fieldset>
            <label class="field">
              <span>JCR 年度</span>
              <input
                v-model="draft.jcrYear"
                type="number"
                min="1900"
                max="2200"
                placeholder="最新" />
            </label>
            <label class="field select-control">
              <span>开放获取</span>
              <select v-model="draft.oaType">
                <option value="">不限</option>
                <option v-for="(text, value) in journalAccessLabels" :key="value" :value="value">
                  {{ text }}
                </option>
              </select>
            </label>
            <label class="field select-control">
              <span>LetPub 新锐分区</span>
              <select v-model="draft.letpubPartition">
                <option value="">不限</option>
                <option v-for="value in 4" :key="value" :value="value">{{ value }} 区</option>
              </select>
            </label>
            <label class="checkbox-field">
              <input v-model="draft.sciOnly" type="checkbox" />
              仅 SCI / SCIE
            </label>
          </div>
          <p v-if="directionError" class="filter-error" role="status">
            学科选项加载失败。
            <button class="text-button" type="button" @click="retryDirections">
              <IconGlyph name="refresh-cw" />
              重试
            </button>
          </p>
        </details>
        <p v-if="filterError" class="filter-error" role="alert">{{ filterError }}</p>
        <div class="filter-actions">
          <button class="quiet-button" type="button" @click="reset">
            <IconGlyph name="rotate-ccw" />
            重置
          </button>
          <button class="apply-button" type="submit">
            <IconGlyph name="list-filter" />
            筛选期刊
          </button>
        </div>
      </form>
    </template>
    <template #matched>
      <div v-if="matches.length" class="matched">
        <span>匹配学科</span>
        <MetadataPill v-for="label in matches" :key="label" tone="accent">{{ label }}</MetadataPill>
      </div>
    </template>
    <ul v-if="result" class="result-card-list">
      <li v-for="item in result.items" :key="item.id">
        <VenueResultCard :title="item.name" @open="emit('detail', item, result.jcrYear)">
          <template #labels>
            <MetadataPill v-if="item.subjects?.[0]" tone="accent">
              <IconGlyph name="tag" />
              {{ subjectName(item.subjects[0]) }}
            </MetadataPill>
            <MetadataPill v-for="index in item.indexes" :key="index" tone="success">
              {{ index }}
            </MetadataPill>
          </template>
          <MetadataPill :tone="item.impactFactor === null ? 'neutral' : 'accent'">
            IF
            <strong>{{ item.impactFactor ?? '—' }}</strong>
          </MetadataPill>
          <MetadataPill
            v-for="value in item.jcrQuartiles"
            :key="value"
            :tone="value === 'Q1' ? 'accent' : 'neutral'">
            JCR {{ value }}
          </MetadataPill>
          <MetadataPill v-if="!item.jcrQuartiles.length">JCR 暂无分区</MetadataPill>
          <MetadataPill v-if="item.issns?.[0]" tone="neutral">
            ISSN {{ item.issns[0] }}
          </MetadataPill>
          <MetadataPill v-if="item.oaType" tone="neutral">
            {{ journalAccessLabels[item.oaType] }}
          </MetadataPill>
        </VenueResultCard>
      </li>
    </ul>
  </VenueResultPanel>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import {
  getJournalDirections,
  searchJournals,
  type JcrQuartile,
  type JournalDirectionsResult,
  type JournalListItem,
  type JournalOaType,
  type JournalSearchParams,
  type JournalSubject,
} from '@/api/interface/journal'
import IconGlyph from './IconGlyph.vue'
import MetadataPill from './MetadataPill.vue'
import { journalAccessLabels } from './presentation'
import { useVenueSearch } from './useVenueSearch'
import VenueResultCard from './VenueResultCard.vue'
import VenueResultPanel from './VenueResultPanel.vue'

defineProps<{ expanded: boolean }>()
const emit = defineEmits<{
  detail: [item: JournalListItem, jcrYear: number | null]
  searched: [params: JournalSearchParams]
  toggleExpanded: []
}>()

const quartiles: JcrQuartile[] = ['Q1', 'Q2', 'Q3', 'Q4']
const { result, busy, error, load, retry } = useVenueSearch(searchJournals)
const keyword = ref('')
const sort = ref<'' | 'if' | 'name'>('')
const filterError = ref('')
const draft = ref(makeDraft())
let applied: JournalSearchParams = {}
const majors = ref<JournalDirectionsResult['items']>([])
const minors = ref<JournalDirectionsResult['items']>([])
const directionErrors = ref({ major: false, minor: false })
const directionError = computed(() => directionErrors.value.major || directionErrors.value.minor)
const directionRequests: Partial<Record<'major' | 'minor', AbortController>> = {}

const matches = computed(() =>
  (result.value?.directions ?? []).flatMap(({ major, minors }) =>
    minors.length ? minors.map(({ minor }) => major + ' / ' + minor) : [major],
  ),
)

function makeDraft(params: JournalSearchParams = {}) {
  return {
    q: params.q ?? '',
    issn: params.issn ?? '',
    jcrQuartile: params.jcrQuartile ?? ('' as JcrQuartile | 'missing' | ''),
    jcrYear: params.jcrYear ?? ('' as number | ''),
    minIf: params.minIf ?? '',
    maxIf: params.maxIf ?? '',
    oaType: params.oaType ?? ('' as JournalOaType | ''),
    letpubPartition: params.letpubPartition ?? ('' as 1 | 2 | 3 | 4 | ''),
    sciOnly: params.sciOnly ?? false,
    major: params.major ?? '',
    minor: params.minor ?? '',
  }
}

function currentSearch(): JournalSearchParams {
  return {
    ...applied,
    keyword: keyword.value,
    ...(sort.value ? { sort: sort.value } : {}),
  }
}

function find(page = 1) {
  return load({ ...currentSearch(), page, pageSize: 5 })
}

function searchTopic(value: string) {
  keyword.value = value
  if (!value && sort.value === 'if') sort.value = ''
  void find()
  return currentSearch()
}

function apply() {
  const { jcrYear, letpubPartition, minIf, maxIf, ...fields } = draft.value
  if (minIf !== '' && maxIf !== '' && Number(minIf) > Number(maxIf)) {
    filterError.value = '影响因子上限须大于或等于下限。'
    return
  }
  filterError.value = ''
  applied = {
    ...fields,
    q: fields.q.trim(),
    issn: fields.issn.trim(),
    ...(minIf !== '' ? { minIf } : {}),
    ...(maxIf !== '' ? { maxIf } : {}),
    ...(jcrYear !== '' ? { jcrYear } : {}),
    ...(letpubPartition !== '' ? { letpubPartition } : {}),
  }
  emit('searched', currentSearch())
  void find()
}

function reset() {
  draft.value = makeDraft()
  filterError.value = ''
  applied = {}
  void loadDirections('minor')
  void find()
}

function restore(params: JournalSearchParams) {
  draft.value = makeDraft(params)
  filterError.value = ''
  keyword.value = params.keyword ?? ''
  sort.value = params.sort === 'name' || params.sort === 'if' ? params.sort : ''
  applied = { ...params }
  delete applied.sort
  void loadDirections('minor', draft.value.major)
  void find()
}

async function loadDirections(level: 'major' | 'minor', major?: string) {
  const list = level === 'major' ? majors : minors
  directionRequests[level]?.abort()
  directionErrors.value[level] = false
  list.value = []
  if (level === 'minor' && !major) return
  const controller = new AbortController()
  directionRequests[level] = controller
  try {
    const data = await getJournalDirections(major, {
      signal: controller.signal,
      skipErrorMessage: true,
    })
    if (!controller.signal.aborted) list.value = data.items
  } catch {
    if (!controller.signal.aborted) directionErrors.value[level] = true
  }
}

function changeMajor() {
  // 小类只对当前大类有效，切换时清理旧值及在途接口。
  draft.value.minor = ''
  void loadDirections('minor', draft.value.major)
}

function retryDirections() {
  if (directionErrors.value.major) void loadDirections('major')
  if (directionErrors.value.minor) void loadDirections('minor', draft.value.major)
}

function subjectName(subject: JournalSubject) {
  return [subject.major, subject.minor].filter(Boolean).join(' / ')
}

onMounted(() => {
  void loadDirections('major')
  void find()
})
onBeforeUnmount(() => Object.values(directionRequests).forEach(controller => controller.abort()))
defineExpose({ searchTopic, restore, itemCount: computed(() => result.value?.items.length ?? 0) })
</script>
