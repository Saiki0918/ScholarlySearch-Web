<template>
  <div class="detail-content conference-detail">
    <dl class="conference-facts">
      <div>
        <dt>当地会期</dt>
        <dd>{{ eventDate || '暂无会期资料' }}</dd>
      </div>
      <div>
        <dt>举办地点</dt>
        <dd>{{ item?.place ?? publication?.place ?? '暂无地点资料' }}</dd>
      </div>
      <div v-if="acceptanceRate != null">
        <dt>参考录用率</dt>
        <dd>{{ acceptanceRate }}%{{ acceptanceNote ? '（' + acceptanceNote + '）' : '' }}</dd>
      </div>
      <div v-else-if="publication?.publisher">
        <dt>出版商</dt>
        <dd>{{ publication.publisher }}</dd>
      </div>
    </dl>

    <div v-if="next" class="next-event">
      <div>
        <p>下一日程</p>
        <strong>{{ nodeTitle(next) }}</strong>
        <p>{{ next.at ? beijingTime(next.at) : '' }}（北京时间）</p>
      </div>
      <div class="countdown" aria-label="日程倒计时">
        <span v-for="part in countdown" :key="part.unit">
          <b>{{ part.value }}</b>
          {{ part.unit }}
        </span>
      </div>
    </div>

    <section class="detail-section">
      <div class="detail-section-heading">
        <h3>重要日程</h3>
        <span v-if="item">北京时间</span>
        <span v-else-if="program">时刻为北京时间</span>
      </div>
      <div v-if="track" class="schedule-ruler" aria-hidden="true">
        <div class="schedule-track" :style="{ '--elapsed': progress(now) + '%' }">
          <span
            v-for="node in dated"
            :key="node.key"
            class="schedule-mark"
            :class="{ 'next-mark': next?.key === node.key }"
            :style="{ left: progress(node.time) + '%' }" />
          <span
            v-if="now > track.start && now < track.end"
            class="schedule-now"
            :style="{ left: progress(now) + '%' }">
            现在
          </span>
        </div>
        <div class="schedule-range">
          <span>{{ track.startLabel }}</span>
          <span>{{ track.endLabel }}</span>
        </div>
      </div>
      <ol v-if="nodes.length" class="schedule-list">
        <li v-for="node in nodes" :key="node.key" :data-state="stateOf(node)">
          <IconGlyph
            :name="next?.key === node.key ? 'circle-dot' : 'circle'"
            class="schedule-dot" />
          <div>
            <strong>{{ nodeTitle(node) }}</strong>
            <p v-if="node.at">
              <time :datetime="node.at">{{ beijingTime(node.at) }}</time>
            </p>
            <p v-else>{{ node.text || '待公布' }}</p>
            <p v-if="node.note">{{ node.note }}</p>
          </div>
          <MetadataPill
            :tone="
              stateOf(node) === 'next'
                ? 'accent'
                : stateOf(node) === 'future'
                  ? 'success'
                  : 'neutral'
            ">
            {{ stateLabels[stateOf(node)] }}
          </MetadataPill>
        </li>
      </ol>
      <p v-if="!item && !program" class="schedule-sync">暂无可核实的投稿截止和录用日程。</p>
      <p v-else-if="!nodes.length" class="muted">暂无重要日程。</p>
    </section>
    <p v-if="item?.fetchedAt" class="schedule-sync">
      日程同步于 {{ beijingTime(item.fetchedAt) }}（北京时间）
    </p>
    <slot name="related" />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'
import type { ConferenceDeadlineKind, ConferenceDetail } from '@/api/interface/conference'
import type { PaperVenue, PublishedConferenceProgram } from '@/api/interface/paper'
import IconGlyph from './IconGlyph.vue'
import MetadataPill from './MetadataPill.vue'
import { beijingTime, deadlineLabels } from './presentation'

const props = defineProps<{
  item: ConferenceDetail | null
  publication: PaperVenue | null
  program: PublishedConferenceProgram | null
}>()
type ScheduleNode = {
  key: string
  kind: ConferenceDeadlineKind | 'opening' | 'event'
  round: number
  at: string | null
  time: number
  text: string | null
  note: string | null
}

const now = ref(Date.now())
let timer: number | undefined
const stateLabels = {
  past: '已过',
  future: '未到',
  next: '下一节点',
  pending: '待公布',
  recorded: '已记录',
}
const eventDate = computed(() => {
  const { item, publication } = props
  return (
    item?.eventDate ||
    publication?.eventDate ||
    [...new Set([publication?.eventStart, publication?.eventEnd].filter(Boolean))].join(' 至 ')
  )
})
const acceptanceRate = computed(() => props.item?.acceptanceRate ?? props.program?.acceptanceRate)
const acceptanceNote = computed(() =>
  props.item?.acceptanceRateYear
    ? props.item.acceptanceRateYear + ' 年'
    : props.program?.acceptanceRateNote,
)

const nodes = computed<ScheduleNode[]>(() => {
  const { item, program } = props
  const entries = (item?.deadlines ?? program?.deadlines ?? []).map(node => ({
    key: node.roundNumber + '-' + node.kind,
    kind: node.kind,
    round: node.roundNumber,
    at: node.deadlineAtUtc,
    text: node.deadlineText,
    note: node.roundNote,
  }))
  const all: Omit<ScheduleNode, 'time'>[] = [...entries]
  const opening = item?.openingAtUtc ?? program?.openingAtUtc ?? null
  if (opening || item?.openingText) {
    all.push({
      key: 'opening',
      kind: 'opening',
      round: 0,
      at: opening,
      text: item?.openingText ?? null,
      note: item?.openingIsDerived ? '开会时刻由 CCFDDL 按会期推算' : null,
    })
  }
  if (!item && !program && eventDate.value) {
    all.push({ key: 'event', kind: 'event', round: 0, at: null, text: eventDate.value, note: null })
  }
  return all
    .map(node => {
      const time = node.at ? Date.parse(node.at) : NaN
      return { ...node, time: Number.isFinite(time) ? time : Infinity }
    })
    .sort((a, b) => {
      const left = orderTime(a)
      const right = orderTime(b)
      return left === right ? a.round - b.round : left - right
    })
})
const dated = computed(() => nodes.value.filter(node => Number.isFinite(node.time)))
const next = computed(() => dated.value.find(node => node.time > now.value))
const track = computed(() => {
  const first = dated.value[0]
  const last = dated.value.at(-1)
  if (!first?.at || !last?.at || first.time === last.time) return null
  return {
    start: first.time,
    end: last.time,
    startLabel: beijingTime(first.at).slice(0, 10),
    endLabel: beijingTime(last.at).slice(0, 10),
  }
})
const countdown = computed(() => {
  if (!next.value) return []
  const available = Math.ceil((next.value.time - now.value) / 1000)
  return [
    { unit: '天', value: Math.floor(available / 86400) },
    { unit: '时', value: String(Math.floor((available % 86400) / 3600)).padStart(2, '0') },
    { unit: '分', value: String(Math.floor((available % 3600) / 60)).padStart(2, '0') },
    { unit: '秒', value: String(available % 60).padStart(2, '0') },
  ]
})

function progress(time: number) {
  const span = track.value
  return span
    ? Math.max(0, Math.min(100, ((time - span.start) / (span.end - span.start)) * 100))
    : 0
}

function orderTime(node: ScheduleNode) {
  // 日期只用于列表排序，只有带明确时区的时刻参与倒计时。
  if (node.at) return node.time
  const date = /^\d{4}-\d{2}-\d{2}$/.test(node.text ?? '') ? Date.parse(node.text ?? '') : NaN
  return Number.isFinite(date) ? date : Infinity
}

function nodeTitle(node: ScheduleNode) {
  if (node.kind === 'event') return '会议举办'
  return node.kind === 'opening'
    ? '会议开幕'
    : '第 ' + node.round + ' 轮 · ' + deadlineLabels[node.kind]
}

function stateOf(node: ScheduleNode): keyof typeof stateLabels {
  if (node.key === next.value?.key) return 'next'
  if (node.kind === 'event' || (!node.at && props.program && node.text)) return 'recorded'
  if (!Number.isFinite(node.time)) return 'pending'
  return node.time <= now.value ? 'past' : 'future'
}

watch(
  () => props.item?.serverNowUtc,
  serverTime => {
    window.clearInterval(timer)
    const parsed = serverTime ? Date.parse(serverTime) : Date.now()
    const baseline = Number.isFinite(parsed) ? parsed : Date.now()
    const started = performance.now()
    // 用服务端时钟校准，倒计时到零后自然切到下一个日程。
    const tick = () => {
      now.value = baseline + performance.now() - started
    }
    tick()
    timer = window.setInterval(tick, 1000)
  },
  { immediate: true },
)
onBeforeUnmount(() => window.clearInterval(timer))
</script>
