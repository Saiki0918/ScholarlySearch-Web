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
            <span aria-hidden="true">‹</span>
            返回论文
          </button>
          <slot name="overline" />
          <div class="dialog-title-line">
            <h2 id="search-dialog-title">{{ title }}</h2>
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
          ×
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
import { onMounted, ref, watch } from 'vue'

const props = defineProps<{
  title: string
  variant: 'library' | 'paper' | 'journal' | 'conference'
  viewKey: string
  back: boolean
}>()
const emit = defineEmits<{ close: []; back: [] }>()
const dialog = ref<HTMLDialogElement | null>(null)
const body = ref<HTMLElement | null>(null)
const closeButton = ref<HTMLButtonElement | null>(null)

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
