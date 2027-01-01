<template>
  <div class="detail-content conference-detail">
    <div class="conference-overview">
      <dl class="conference-facts">
        <div>
          <dt>当地会期</dt>
          <dd>{{ item.eventDate || '暂无会期资料' }}</dd>
        </div>
        <div>
          <dt>举办地点</dt>
          <dd>{{ item.place ?? '暂无地点资料' }}</dd>
        </div>
        <div v-if="item.acceptanceRate !== null">
          <dt>参考录用率</dt>
          <dd>
            {{ item.acceptanceRate }}%{{
              item.acceptanceRateYear ? '（' + item.acceptanceRateYear + ' 年）' : ''
            }}
          </dd>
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
    </div>

    <section class="detail-section conference-schedule">
      <div class="schedule-heading">
        <div class="detail-section-heading">
          <h3 :id="scheduleId">重要日程</h3>
          <span>北京时间</span>
        </div>
        <div v-if="track" class="schedule-ruler">
          <div
            class="schedule-scale"
            :style="{ '--mark-span': (dated.length - 1) * markGap + 'px' }">
            <div class="schedule-track" :style="{ '--elapsed': elapsed }">
              <button
                v-for="(node, index) in dated"
                :key="node.key"
                type="button"
                class="schedule-mark"
                :class="{ 'next-mark': next?.key === node.key }"
                :style="{ left: markPosition(node.time, index) }"
                :title="nodeTitle(node) + ' · ' + beijingTime(node.at)"
                :aria-label="nodeTitle(node) + ' · ' + beijingTime(node.at)"
                :aria-controls="scheduleId + '-' + node.key"
                :aria-pressed="selectedKey === node.key"
                @click="selectScheduleNode(node.key)" />
              <span
                v-if="now > track.start && now < track.end"
                class="schedule-now"
                :style="{ left: elapsed }">
                现在
              </span>
            </div>
            <div class="schedule-range">
              <span>{{ track.startLabel }}</span>
              <span v-if="track.start !== track.end">{{ track.endLabel }}</span>
            </div>
          </div>
        </div>
      </div>
      <div
        ref="scheduleViewport"
        class="schedule-viewport"
        role="region"
        :aria-labelledby="scheduleId"
        :tabindex="nodes.length ? 0 : undefined">
        <ol v-if="nodes.length" class="schedule-list">
          <li
            v-for="node in nodes"
            :id="scheduleId + '-' + node.key"
            :key="node.key"
            :data-state="stateOf(node)"
            :aria-current="selectedKey === node.key || undefined">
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
        <p v-else class="muted">暂无重要日程。</p>
        <p v-if="item.fetchedAt" class="schedule-sync">
          日程同步于 {{ beijingTime(item.fetchedAt) }}（北京时间）
        </p>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import type { ConferenceDeadlineKind, ConferenceDetail } from '@/api/interface/conference'
import MetadataPill from '@/components/MetadataPill/index.vue'
import IconGlyph from './IconGlyph.vue'
import { beijingTime, deadlineLabels } from './presentation'

const props = defineProps<{ item: ConferenceDetail }>()
type ScheduleNode = {
  key: string
  kind: ConferenceDeadlineKind | 'opening'
  round: number
  at: string | null
  time: number
  text: string | null
  note: string | null
}

const now = ref(Date.now())
const scheduleId = useId()
const scheduleViewport = ref<HTMLElement>()
const selectedKey = ref<string>()
const markGap = 24
let timer: number | undefined
const stateLabels = {
  past: '已过',
  future: '未到',
  next: '下一节点',
  pending: '待公布',
}

const nodes = computed<ScheduleNode[]>(() => {
  const { item } = props
  const all: Omit<ScheduleNode, 'time'>[] = item.deadlines.map(node => ({
    key: node.roundNumber + '-' + node.kind,
    kind: node.kind,
    round: node.roundNumber,
    at: node.deadlineAtUtc,
    text: node.deadlineText,
    note: node.roundNote,
  }))
  if (item.openingAtUtc || item.openingText) {
    all.push({
      key: 'opening',
      kind: 'opening',
      round: 0,
      at: item.openingAtUtc,
      text: item.openingText,
      note: item.openingIsDerived ? '开会时刻由 CCFDDL 按会期推算' : null,
    })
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
const dated = computed(() =>
  nodes.value.filter(
    (node): node is ScheduleNode & { at: string } => node.at !== null && Number.isFinite(node.time),
  ),
)
const next = computed(() => dated.value.find(node => node.time > now.value))
const track = computed(() => {
  const first = dated.value[0]
  const last = dated.value.at(-1)
  if (!first?.at || !last?.at) return null
  return {
    start: first.time,
    end: last.time,
    startLabel: beijingTime(first.at).slice(0, 10),
    endLabel: beijingTime(last.at).slice(0, 10),
  }
})
const elapsed = computed(() => {
  const span = track.value
  if (!span || now.value <= span.start) return '0%'
  if (now.value >= span.end) return '100%'

  // “现在”也随节点间距调整，始终落在正确的两个时间点之间。
  const index = dated.value.findIndex(node => node.time > now.value)
  const left = dated.value[index - 1].time
  const right = dated.value[index].time
  return markPosition(now.value, index - 1 + (now.value - left) / (right - left))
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

function markPosition(time: number, index: number) {
  const span = track.value
  const ratio = span && span.end > span.start ? (time - span.start) / (span.end - span.start) : 0.5
  // 为相邻或同时发生的日程保留独立的点击范围，其余空间仍按时间分配。
  const offset = (index - ratio * (dated.value.length - 1)) * markGap
  return `calc(${ratio * 100}% + (${offset}px))`
}

function selectScheduleNode(key: string) {
  const viewport = scheduleViewport.value
  const row = document.getElementById(scheduleId + '-' + key)
  if (!viewport || !row) return

  selectedKey.value = key
  // 仅滚动日程列表，保留弹窗上方信息和时间轴的位置。
  const offset = row.getBoundingClientRect().top - viewport.getBoundingClientRect().top
  const inset = Math.max(0, (viewport.clientHeight - row.offsetHeight) / 2)
  viewport.scrollTo({ top: viewport.scrollTop + offset - inset })
}

function orderTime(node: ScheduleNode) {
  // 日期只用于列表排序，只有带明确时区的时刻参与倒计时。
  if (node.at) return node.time
  const date = /^\d{4}-\d{2}-\d{2}$/.test(node.text ?? '') ? Date.parse(node.text ?? '') : NaN
  return Number.isFinite(date) ? date : Infinity
}

function nodeTitle(node: ScheduleNode) {
  return node.kind === 'opening'
    ? '会议开幕'
    : '第 ' + node.round + ' 轮 · ' + deadlineLabels[node.kind]
}

function stateOf(node: ScheduleNode): keyof typeof stateLabels {
  if (node.key === next.value?.key) return 'next'
  if (!Number.isFinite(node.time)) return 'pending'
  return node.time <= now.value ? 'past' : 'future'
}

watch(
  () => props.item.serverNowUtc,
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
