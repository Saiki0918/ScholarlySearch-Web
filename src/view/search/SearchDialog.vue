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
          class="icon-button dialog-close"
          type="button"
          aria-label="关闭弹窗"
          autofocus
          @click="close">
          <IconGlyph name="x" />
        </button>
      </header>
      <div class="dialog-body">
        <slot />
      </div>
      <footer v-if="variant !== 'history'" class="dialog-footer">
        <div class="dialog-footer-actions"><slot name="footer" /></div>
        <button class="quiet-button" type="button" @click="close">关闭</button>
      </footer>
    </div>
  </dialog>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import IconGlyph from './IconGlyph.vue'

const props = defineProps<{
  title: string
  year: number | null
  variant: 'history' | 'journal' | 'conference'
}>()
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement | null>(null)

// 仅拆分与记录年份一致的标题后缀，保留会议名称里原有的数字。
const yearSuffix = computed(() => ' ' + props.year)
const titleYear = computed(() =>
  props.year && props.title.endsWith(yearSuffix.value) ? props.year : null,
)
const titleText = computed(() =>
  titleYear.value ? props.title.slice(0, -yearSuffix.value.length) : props.title,
)

// 原生模态弹窗负责键盘焦点边界和 Escape 关闭。
onMounted(() => dialog.value?.showModal())

function close() {
  dialog.value?.close()
}
</script>
