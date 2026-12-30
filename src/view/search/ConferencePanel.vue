<template>
  <VenueResultPanel
    kind="conference"
    :expanded="expanded"
    :busy="busy"
    :error="error"
    :total="result?.total ?? null"
    :page="result?.page ?? 1"
    :pages="result ? Math.ceil(result.total / result.pageSize) : 0"
    :note="result ? '投稿时间为北京时间' : ''"
    @retry="retry"
    @toggle-expanded="emit('toggleExpanded')"
    @page="find">
    <template #sort>
      <label class="sort-field select-control">
        <span>排序</span>
        <select v-model="sort" aria-label="会议排序" @change="find()">
          <option value="deadline">
            {{ keyword && !appliedField ? '相关性 / 日程' : '日程优先' }}
          </option>
          <option value="name">简称 A–Z</option>
        </select>
      </label>
    </template>
    <template #filters>
      <form class="catalog-form" aria-label="会议筛选" @submit.prevent="apply">
        <div class="filter-row">
          <label class="field field--grow">
            <span>会名</span>
            <input v-model="draft.q" type="search" placeholder="会议全名或简称" maxlength="512" />
          </label>
          <label class="field select-control">
            <span>CCF 等级</span>
            <select v-model="draft.rating">
              <option value="">不限</option>
              <option v-for="rating in ratings" :key="rating" :value="rating">
                {{ rating }} 类
              </option>
            </select>
          </label>
          <label class="field select-control">
            <span>投稿 / 会期</span>
            <select v-model="draft.status">
              <option value="all">全部</option>
              <option value="upcoming">未截止</option>
              <option value="opening">待开会</option>
              <option value="pending">待公布</option>
              <option value="closed">已截止</option>
            </select>
          </label>
        </div>
        <details class="extra-settings">
          <summary>
            <IconGlyph name="chevron-down" class="disclosure-icon" />
            更多筛选
          </summary>
          <div class="extra-fields">
            <label class="field select-control">
              <span>CCF 领域</span>
              <select v-model="draft.field">
                <option value="">不限</option>
                <option v-for="(text, code) in fieldNames" :key="code" :value="code">
                  {{ text }}
                </option>
              </select>
            </label>
            <label class="field">
              <span>届次年份</span>
              <input v-model="draft.year" type="number" min="1900" max="9999" placeholder="不限" />
            </label>
          </div>
        </details>
        <div class="filter-actions">
          <button class="quiet-button" type="button" @click="reset">
            <IconGlyph name="rotate-ccw" />
            重置
          </button>
          <button class="apply-button" type="submit">
            <IconGlyph name="list-filter" />
            筛选会议
          </button>
        </div>
      </form>
    </template>
    <template #matched>
      <div v-if="result?.directions.length" class="matched">
        <span>匹配领域</span>
        <MetadataPill v-for="item in result.directions" :key="item.field" tone="accent">
          {{ fieldNames[item.field] ?? item.name }}
        </MetadataPill>
      </div>
      <p v-else-if="result && keyword && appliedField" class="matched">当前按手选 CCF 领域筛选</p>
    </template>
    <ul v-if="result" class="result-card-list">
      <li v-for="item in result.items" :key="item.id">
        <VenueResultCard
          :title="item.shortName"
          :subtitle="item.name"
          :year="item.year"
          @open="emit('detail', item)">
          <template #labels>
            <MetadataPill tone="accent">
              <IconGlyph name="tag" />
              CCF {{ item.rating }}
            </MetadataPill>
            <MetadataPill tone="neutral">{{ fieldNames[item.field] ?? item.field }}</MetadataPill>
          </template>
          <MetadataPill :tone="item.submissionStatus === 'upcoming' ? 'success' : 'neutral'">
            {{ submissionLabels[item.submissionStatus] }}
          </MetadataPill>
          <MetadataPill v-if="item.nextSubmission" tone="neutral">
            {{ deadlineLabels[item.nextSubmission.kind] }}
            <time :datetime="item.nextSubmission.deadlineAtUtc">
              {{ beijingTime(item.nextSubmission.deadlineAtUtc).slice(0, 10) }}
            </time>
          </MetadataPill>
        </VenueResultCard>
      </li>
    </ul>
  </VenueResultPanel>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import {
  searchConferences,
  type ConferenceListItem,
  type ConferenceRating,
  type ConferenceSearchParams,
} from '@/api/interface/conference'
import IconGlyph from './IconGlyph.vue'
import MetadataPill from './MetadataPill.vue'
import { beijingTime, deadlineLabels, fieldNames, submissionLabels } from './presentation'
import { useVenueSearch } from './useVenueSearch'
import VenueResultCard from './VenueResultCard.vue'
import VenueResultPanel from './VenueResultPanel.vue'

defineProps<{ expanded: boolean }>()
const emit = defineEmits<{
  detail: [item: ConferenceListItem]
  searched: [params: ConferenceSearchParams]
  toggleExpanded: []
}>()

const ratings: ConferenceRating[] = ['A', 'B', 'C']
const { result, busy, error, load, retry } = useVenueSearch(searchConferences)
const keyword = ref('')
const sort = ref<'deadline' | 'name'>('deadline')
const draft = ref(makeDraft())
const appliedField = ref('')
let applied: ConferenceSearchParams = {}

function makeDraft(params: ConferenceSearchParams = {}) {
  return {
    q: params.q ?? '',
    rating: params.rating ?? ('' as ConferenceRating | ''),
    status: params.status ?? ('all' as NonNullable<ConferenceSearchParams['status']>),
    field: params.field ?? '',
    year: params.year ?? ('' as number | ''),
  }
}

function currentSearch(): ConferenceSearchParams {
  return { ...applied, keyword: keyword.value, sort: sort.value }
}

function find(page = 1) {
  return load({ ...currentSearch(), page, pageSize: 5 })
}

function searchTopic(value: string) {
  keyword.value = value
  void find()
  return currentSearch()
}

function apply() {
  const { year, ...fields } = draft.value
  applied = { ...fields, q: fields.q.trim(), ...(year !== '' ? { year } : {}) }
  appliedField.value = fields.field
  emit('searched', currentSearch())
  void find()
}

function reset() {
  draft.value = makeDraft()
  applied = {}
  appliedField.value = ''
  void find()
}

function restore(params: ConferenceSearchParams) {
  draft.value = makeDraft(params)
  applied = params
  appliedField.value = params.field ?? ''
  keyword.value = params.keyword ?? ''
  sort.value = params.sort ?? 'deadline'
  void find()
}

onMounted(() => void find())
defineExpose({ searchTopic, restore, itemCount: computed(() => result.value?.items.length ?? 0) })
</script>
