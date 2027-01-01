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
      <div class="sort-field">
        <span>排序</span>
        <VenueSelect v-model="sort" label="会议排序" tone="conference" @change="find()">
          <ElOption
            value="deadline"
            :label="keyword && !appliedField ? '相关性 / 日程' : '日程优先'" />
          <ElOption value="name" label="简称 A–Z" />
        </VenueSelect>
      </div>
    </template>
    <template #filters>
      <VenueFilterForm kind="会议" @apply="apply" @reset="reset">
        <div class="filter-row">
          <label class="field field--grow">
            <span>会名</span>
            <input v-model="draft.q" type="search" placeholder="会议全名或简称" maxlength="512" />
          </label>
          <div class="field field--select">
            <span>CCF 等级</span>
            <VenueSelect v-model="draft.rating" label="CCF 等级" tone="conference">
              <ElOption value="" label="不限" />
              <ElOption
                v-for="rating in ratings"
                :key="rating"
                :value="rating"
                :label="rating + ' 类'" />
            </VenueSelect>
          </div>
          <div class="field field--select">
            <span>投稿 / 会期</span>
            <VenueSelect v-model="draft.status" label="投稿 / 会期" tone="conference">
              <ElOption value="all" label="全部" />
              <ElOption value="upcoming" label="未截止" />
              <ElOption value="opening" label="待开会" />
              <ElOption value="pending" label="待公布" />
              <ElOption value="closed" label="已截止" />
            </VenueSelect>
          </div>
        </div>
        <template #advanced>
          <div class="extra-fields">
            <div class="field field--select">
              <span>CCF 领域</span>
              <VenueSelect v-model="draft.field" label="CCF 领域" tone="conference">
                <ElOption value="" label="不限" />
                <ElOption
                  v-for="(text, code) in fieldNames"
                  :key="code"
                  :value="code"
                  :label="text" />
              </VenueSelect>
            </div>
            <label class="field">
              <span>届次年份</span>
              <input v-model="draft.year" type="number" min="1900" max="9999" placeholder="不限" />
            </label>
          </div>
        </template>
      </VenueFilterForm>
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
            {{
              item.nextSubmission
                ? upcomingSubmissionLabels[item.nextSubmission.kind]
                : submissionLabels[item.submissionStatus]
            }}
          </MetadataPill>
          <MetadataPill v-if="item.nextSubmission" tone="neutral">
            截止时间
            <time :datetime="item.nextSubmission.deadlineAtUtc">
              {{ beijingTime(item.nextSubmission.deadlineAtUtc) }}
            </time>
          </MetadataPill>
        </VenueResultCard>
      </li>
    </ul>
  </VenueResultPanel>
</template>

<script setup lang="ts">
import { ElOption } from 'element-plus'
import { onMounted, ref } from 'vue'
import {
  searchConferences,
  type ConferenceListItem,
  type ConferenceRating,
  type ConferenceSearchParams,
} from '@/api/interface/conference'
import MetadataPill from '@/components/MetadataPill/index.vue'
import IconGlyph from './IconGlyph.vue'
import { beijingTime, fieldNames, submissionLabels, upcomingSubmissionLabels } from './presentation'
import { useVenueSearch } from './useVenueSearch'
import VenueFilterForm from './VenueFilterForm.vue'
import VenueResultCard from './VenueResultCard.vue'
import VenueResultPanel from './VenueResultPanel.vue'
import VenueSelect from './VenueSelect.vue'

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
defineExpose({ searchTopic, restore })
</script>
