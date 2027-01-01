<template>
  <section
    :class="['catalog catalog--venue', 'catalog--' + kind]"
    :data-expanded="expanded ? '' : undefined"
    :aria-label="title">
    <button
      v-if="!expanded"
      ref="entryButton"
      class="catalog-entry"
      type="button"
      :aria-label="'查看全部' + title"
      :aria-describedby="kind + '-entry-count'"
      :aria-controls="kind + '-results'"
      aria-expanded="false"
      @click="toggleExpanded">
      <span class="catalog-entry-copy">
        <span class="catalog-entry-title">{{ title }}</span>
        <span :id="kind + '-entry-count'" class="catalog-entry-count">
          <span v-if="busy || error" class="catalog-entry-status">
            <IconGlyph v-if="busy" name="loader-circle" class="loading-icon" />
            {{ busy ? '正在查询…' : '查询失败' }}
          </span>
          <template v-else>
            <strong>{{ formattedTotal }}</strong>
            <span>{{ unit }}</span>
          </template>
        </span>
        <span class="catalog-entry-action">
          查看全部
          <IconGlyph name="arrow-right" />
        </span>
      </span>
      <span class="catalog-entry-art" aria-hidden="true">
        <span class="catalog-entry-cover"><IconGlyph :name="catalogIcon" /></span>
      </span>
    </button>
    <header class="catalog-header">
      <div class="catalog-heading">
        <span class="catalog-icon">
          <IconGlyph :name="catalogIcon" />
        </span>
        <h2 :id="kind + '-heading'">{{ title }}</h2>
        <p class="catalog-count" role="status">
          <strong>{{ busy ? '…' : formattedTotal }}</strong>
          {{ unit }}
        </p>
      </div>
      <slot name="sort" />
      <button
        v-if="expanded"
        ref="backButton"
        class="quiet-button catalog-view-toggle"
        type="button"
        aria-label="返回期刊与会议总览"
        @click="toggleExpanded">
        <IconGlyph name="arrow-left" />
        返回总览
      </button>
    </header>
    <slot name="filters" />
    <slot name="matched" />
    <div :id="kind + '-results'" class="result-list" :aria-busy="busy">
      <!-- 两个目录分别按自己的请求状态显示加载插图。 -->
      <p v-if="busy" class="panel-message panel-loading" role="status">
        <img :src="loadingImage" width="132" height="108" alt="" />
        <span>正在查询…</span>
      </p>
      <div v-else-if="error" class="panel-message" role="status">
        <p>{{ error }}</p>
        <button class="quiet-button" type="button" @click="emit('retry')">
          <IconGlyph name="refresh-cw" />
          重试
        </button>
      </div>
      <p v-else-if="!total" class="panel-message" role="status">没有符合条件的结果。</p>
      <slot v-else />
    </div>
    <footer class="catalog-footer">
      <span>{{ note }}</span>
      <nav v-if="pages > 1" class="pagination" :aria-label="title + '结果分页'">
        <button
          class="icon-button"
          type="button"
          :disabled="page <= 1"
          :aria-label="title + '上一页'"
          @click="emit('page', page - 1)">
          <IconGlyph name="chevron-left" />
        </button>
        <span>{{ page }} / {{ pages }}</span>
        <button
          class="icon-button"
          type="button"
          :disabled="page >= pages"
          :aria-label="title + '下一页'"
          @click="emit('page', page + 1)">
          <IconGlyph name="chevron-right" />
        </button>
      </nav>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import loadingImage from '@/assets/svg/empty/space.svg'
import IconGlyph from './IconGlyph.vue'

const props = defineProps<{
  kind: 'journal' | 'conference'
  expanded: boolean
  busy: boolean
  error: string
  total: number | null
  page: number
  pages: number
  note: string
}>()
const emit = defineEmits<{ retry: []; page: [page: number]; toggleExpanded: [] }>()

const isJournal = computed(() => props.kind === 'journal')
const title = computed(() => (isJournal.value ? '期刊' : '会议'))
const unit = computed(() => (isJournal.value ? '本' : '场'))
const catalogIcon = computed(() => (isJournal.value ? 'book-open-text' : 'calendar-days'))
const formattedTotal = computed(() => props.total?.toLocaleString('zh-CN') ?? '—')
const entryButton = ref<HTMLButtonElement | null>(null)
const backButton = ref<HTMLButtonElement | null>(null)

async function toggleExpanded() {
  emit('toggleExpanded')
  // 窄屏入口和返回按钮互相替换，切换后把焦点交给当前按钮。
  await nextTick()
  const nextButton = props.expanded ? backButton.value : entryButton.value
  nextButton?.focus()
}
</script>
