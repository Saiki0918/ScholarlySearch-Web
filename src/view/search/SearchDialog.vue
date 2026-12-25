<template>
  <dialog
    ref="dialog"
    :class="['search-dialog', 'search-dialog--' + variant]"
    aria-labelledby="search-dialog-title"
    @click.self="close"
    @close="emit('close')">
    <div class="dialog-frame">
      <header class="dialog-heading">
        <div class="dialog-title-group">
          <button v-if="back" class="dialog-back" type="button" @click="emit('back')">
            <IconGlyph name="arrow-left" />
            返回论文
          </button>
          <slot name="overline" />
          <div class="dialog-title-line">
            <h2 id="search-dialog-title">
              {{ titleText }}
              <span v-if="titleYear" class="dialog-title-year">{{ ' ' }}{{ titleYear }}</span>
            </h2>
            <slot name="title-meta" />
          </div>
          <slot name="subtitle" />
        </div>
        <button
          ref="closeButton"
          class="icon-button dialog-close"
          type="button"
          aria-label="关闭弹窗"
          autofocus
          @click="close">
          <IconGlyph name="x" />
        </button>
      </header>
      <div ref="body" class="dialog-body">
        <slot />
      </div>
      <footer v-if="variant !== 'library'" class="dialog-footer">
        <div class="dialog-footer-actions"><slot name="footer" /></div>
        <button class="quiet-button" type="button" @click="close">关闭</button>
      </footer>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import IconGlyph from './IconGlyph.vue'

const props = defineProps<{
  title: string
  year: number | null
  variant: 'library' | 'paper' | 'journal' | 'conference'
  viewKey: string
  back: boolean
}>()
const emit = defineEmits<{ close: []; back: [] }>()
const dialog = ref<HTMLDialogElement | null>(null)
const body = ref<HTMLElement | null>(null)
const closeButton = ref<HTMLButtonElement | null>(null)

// 仅拆分与记录年份一致的标题后缀，保留会议名称里原有的数字。
const yearSuffix = computed(() => ' ' + props.year)
const titleYear = computed(() =>
  props.year && props.title.endsWith(yearSuffix.value) ? props.year : null,
)
const titleText = computed(() =>
  titleYear.value ? props.title.slice(0, -yearSuffix.value.length) : props.title,
)

// 同一个原生弹窗内切换详情，保留焦点边界和返回原列表的位置。
onMounted(() => dialog.value?.showModal())
watch(
  () => props.viewKey,
  () => {
    if (body.value) body.value.scrollTop = 0
    closeButton.value?.focus({ preventScroll: true })
  },
  { flush: 'post' },
)

function close() {
  dialog.value?.close()
}
</script>
