<template>
  <section
    :class="['catalog catalog--venue', 'catalog--' + kind]"
    :aria-labelledby="kind + '-heading'">
    <header class="catalog-header">
      <div class="catalog-heading">
        <span class="catalog-icon" aria-hidden="true">
          <i :class="kind === 'journal' ? 'book-icon' : 'calendar-icon'"></i>
        </span>
        <h2 :id="kind + '-heading'">{{ title }}</h2>
        <p class="catalog-count" role="status">
          <strong>{{ busy ? '…' : (total?.toLocaleString('zh-CN') ?? '—') }}</strong>
          {{ kind === 'journal' ? '本' : '场' }}
        </p>
      </div>
      <slot name="sort" />
    </header>
    <slot name="filters" />
    <slot name="matched" />
    <div class="result-list" :aria-busy="busy">
      <p v-if="busy" class="panel-message" role="status">
        <i class="loading-dot"></i>
        正在查询…
      </p>
      <div v-else-if="error" class="panel-message" role="status">
        <p>{{ error }}</p>
        <button class="quiet-button" type="button" @click="emit('retry')">重试</button>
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
          ‹
        </button>
        <span>{{ page }} / {{ pages }}</span>
        <button
          class="icon-button"
          type="button"
          :disabled="page >= pages"
          :aria-label="title + '下一页'"
          @click="emit('page', page + 1)">
          ›
        </button>
      </nav>
    </footer>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{
  kind: 'journal' | 'conference'
  busy: boolean
  error: string
  total: number | null
  page: number
  pages: number
  note: string
}>()
const emit = defineEmits<{ retry: []; page: [page: number] }>()

const title = computed(() => (props.kind === 'journal' ? '期刊' : '会议'))
</script>
