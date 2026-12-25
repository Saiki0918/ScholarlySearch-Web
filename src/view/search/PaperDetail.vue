<template>
  <div class="detail-content paper-detail">
    <button v-if="lookup" class="publication-card" type="button" @click="emit('venue', paper)">
      <span class="publication-icon">
        <IconGlyph
          :name="
            venue?.kind === 'conference'
              ? 'calendar-days'
              : venue?.kind === 'journal'
                ? 'book-open-text'
                : 'library-big'
          " />
      </span>
      <span class="publication-main">
        <span class="publication-label">
          {{
            venue?.kind === 'journal'
              ? '所属期刊'
              : venue?.kind === 'conference'
                ? '所属会议'
                : '正式发表来源'
          }}
        </span>
        <strong>{{ venue ? paperVenueTitle(venue) : '查询期刊或会议资料' }}</strong>
        <span
          v-if="venue?.kind === 'conference' && paperVenueTitle(venue) !== venue.name"
          class="publication-subtitle">
          {{ venue.name }}
        </span>
        <span v-if="venue?.issns?.length" class="badge-set">
          <MetadataPill v-for="issn in venue.issns" :key="issn" tone="neutral">
            ISSN {{ issn }}
          </MetadataPill>
        </span>
      </span>
      <IconGlyph name="chevron-right" class="publication-arrow" />
    </button>
    <div
      :class="[
        'paper-detail-grid',
        { 'paper-detail-grid--compact': !paper.abstract && !paper.publicationReference },
      ]">
      <section class="detail-section paper-abstract">
        <h3>摘要</h3>
        <p :class="{ muted: !paper.abstract }">{{ paper.abstract ?? '该索引未提供摘要。' }}</p>
        <p v-if="paper.publicationReference" class="paper-reference">
          <strong>发表备注</strong>
          {{ paper.publicationReference }}
        </p>
      </section>
      <aside class="paper-index-card" aria-label="题录信息">
        <h3>题录信息</h3>
        <dl class="paper-index-facts">
          <div v-if="paper.year">
            <dt>{{ paper.kind === 'preprint' ? '发布年份' : '发表年份' }}</dt>
            <dd>{{ paper.year }}</dd>
          </div>
          <div v-if="paper.citationCount !== null">
            <dt>引用量</dt>
            <dd>{{ paper.citationCount }}</dd>
          </div>
          <div v-if="!venue && paper.source">
            <dt>{{ paper.kind === 'preprint' ? '预印本来源' : '题录来源' }}</dt>
            <dd>{{ paper.source }}</dd>
          </div>
          <div>
            <dt>检索平台</dt>
            <dd class="badge-set">
              <MetadataPill v-for="platform in paper.platforms" :key="platform" tone="neutral">
                {{ paperPlatforms[platform] }}
              </MetadataPill>
            </dd>
          </div>
          <div v-if="paper.doi || paper.publishedDoi">
            <dt>{{ paper.doi ? 'DOI' : '正式发表 DOI' }}</dt>
            <dd class="detail-identifier">{{ paper.doi || paper.publishedDoi }}</dd>
            <dd>
              <button class="text-button" type="button" @click="copyDoi">
                <IconGlyph name="copy" />
                复制 DOI
              </button>
            </dd>
          </div>
        </dl>
        <p v-if="notice" class="muted" role="status">{{ notice }}</p>
      </aside>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { paperPlatforms, type Paper } from '@/api/interface/paper'
import IconGlyph from './IconGlyph.vue'
import MetadataPill from './MetadataPill.vue'
import { paperVenue, paperVenueLookup, paperVenueTitle } from './paperPublication'

const props = defineProps<{ paper: Paper }>()
const emit = defineEmits<{ venue: [paper: Paper] }>()
const notice = ref('')
const venue = computed(() => paperVenue(props.paper))
const lookup = computed(() => paperVenueLookup(props.paper))

async function copyDoi() {
  const doi = props.paper.doi || props.paper.publishedDoi
  if (!doi) return
  try {
    await navigator.clipboard.writeText(doi)
    notice.value = 'DOI 已复制。'
  } catch {
    notice.value = '无法访问剪贴板，可选中 DOI 手动复制。'
  }
}

function exportRis() {
  const paper = props.paper
  const risType = { journal: 'JOUR', conference: 'CONF', preprint: 'UNPB', other: 'GEN' }
  const lines = ['TY  - ' + risType[paper.kind]]

  // 上游换行折叠为普通空格，保证每个 RIS 字段独占一行。
  function add(field: string, value: string | number | null) {
    if (value !== null && value !== '')
      lines.push(field + '  - ' + String(value).replace(/\s+/g, ' '))
  }

  add('TI', paper.title)
  paper.authors.forEach(author => add('AU', author))
  add('PY', paper.year)
  add('T2', venue.value?.name ?? paper.source)
  add('DO', paper.doi)
  add('UR', paper.url)
  add('AB', paper.abstract)
  lines.push('ER  - ', '')
  const url = URL.createObjectURL(
    new Blob([lines.join('\r\n')], { type: 'application/x-research-info-systems;charset=utf-8' }),
  )
  const download = document.createElement('a')
  download.href = url
  download.download =
    (paper.title
      .replace(/[<>:"/\\|?*\x00-\x1F]/g, '')
      .slice(0, 80)
      .trim() || 'paper') + '.ris'
  download.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

defineExpose({ exportRis })
</script>
