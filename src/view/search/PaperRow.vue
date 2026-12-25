<template>
  <article class="result-card paper-row" :data-kind="paper.kind">
    <header class="paper-row-header">
      <div class="paper-tags">
        <MetadataPill tone="accent">
          <IconGlyph name="tag" />
          {{ paperKindLabels[paper.kind] }}
        </MetadataPill>
        <MetadataPill v-if="paper.isOpenAccess" tone="success">开放获取</MetadataPill>
        <span v-if="paper.year" class="paper-year">{{ paper.year }}</span>
      </div>
      <button
        class="paper-bookmark"
        type="button"
        :aria-label="saved ? '取消收藏' : '收藏论文'"
        :title="saved ? '取消收藏' : '收藏论文'"
        :aria-pressed="saved"
        @click="emit('save', paper)">
        <IconGlyph :name="saved ? 'bookmark-check' : 'bookmark'" />
      </button>
    </header>
    <h3>
      <button class="result-card-title paper-title" type="button" @click="emit('detail', paper)">
        {{ paper.title }}
      </button>
    </h3>
    <p v-if="paper.authors.length || paper.matchedAuthor" class="paper-authors">
      <strong v-if="paper.matchedAuthor" class="paper-matched-author">
        {{ paper.matchedAuthor }}
      </strong>
      <span v-if="listedAuthors.length">
        {{ paper.matchedAuthor ? ' · ' : '' }}{{ listedAuthors.join(' · ') }}
      </span>
      <span v-if="paper.authors.length > 3">等</span>
    </p>
    <footer class="paper-row-footer">
      <div class="paper-source">
        <button
          v-if="venue"
          class="paper-venue-link"
          type="button"
          :title="'查看' + (venue.kind === 'journal' ? '期刊' : '会议') + '详情'"
          @click="emit('venue', paper)">
          <IconGlyph :name="venue.kind === 'journal' ? 'book-open-text' : 'calendar-days'" />
          <span>{{ paperVenueTitle(venue) }}</span>
          <IconGlyph name="chevron-right" />
        </button>
        <button
          v-else-if="lookup"
          class="paper-venue-link"
          type="button"
          @click="emit('venue', paper)">
          <IconGlyph name="library-big" />
          <span>查看发表来源</span>
          <IconGlyph name="chevron-right" />
        </button>
        <MetadataPill v-if="venue?.issns?.[0]" tone="neutral">
          ISSN {{ venue.issns[0] }}
        </MetadataPill>
        <MetadataPill v-if="paper.citationCount !== null" tone="neutral">
          被引 {{ paper.citationCount }}
        </MetadataPill>
        <span v-if="!venue && !lookup" class="paper-index">{{ sourceLine }}</span>
      </div>
      <div class="paper-row-actions">
        <a
          v-if="webUrl(paper.pdfUrl)"
          :href="webUrl(paper.pdfUrl)"
          class="quiet-button"
          target="_blank"
          rel="noopener noreferrer">
          PDF
          <IconGlyph name="external-link" />
        </a>
        <a
          v-if="webUrl(paper.url)"
          :href="webUrl(paper.url)"
          class="quiet-button"
          target="_blank"
          rel="noopener noreferrer">
          原文
          <IconGlyph name="external-link" />
        </a>
      </div>
    </footer>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { paperPlatforms, type Paper } from '@/api/interface/paper'
import IconGlyph from './IconGlyph.vue'
import MetadataPill from './MetadataPill.vue'
import { paperVenue, paperVenueLookup, paperVenueTitle } from './paperPublication'
import { paperKindLabels, webUrl } from './presentation'

const props = defineProps<{ paper: Paper; saved: boolean }>()
const emit = defineEmits<{ detail: [paper: Paper]; save: [paper: Paper]; venue: [paper: Paper] }>()
const venue = computed(() => paperVenue(props.paper))
const lookup = computed(() => paperVenueLookup(props.paper))
const listedAuthors = computed(() => {
  const match = props.paper.matchedAuthor
  return match
    ? props.paper.authors.filter(author => author !== match).slice(0, 2)
    : props.paper.authors.slice(0, 3)
})
const sourceLine = computed(() => {
  const indexes = props.paper.platforms.map(platform => paperPlatforms[platform])
  return [...new Set([props.paper.source, ...indexes])].filter(Boolean).join(' · ')
})
</script>
