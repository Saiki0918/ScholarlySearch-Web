<template>
  <ElTooltip
    v-model:visible="visible"
    :content="description"
    :trigger="trigger"
    :teleported="false"
    :hide-after="150"
    :offset="6"
    :popper-options="popperOptions"
    placement="bottom"
    strategy="fixed"
    effect="light"
    popper-class="journal-metric-tooltip">
    <button
      ref="button"
      class="journal-metric-help"
      type="button"
      :aria-label="label + '说明'"
      @focus="showOnFocus"
      @blur="visible = false">
      <IconGlyph name="info" />
    </button>
  </ElTooltip>
</template>

<script setup lang="ts">
import { ElTooltip } from 'element-plus'
import { computed, ref, watch } from 'vue'
import IconGlyph from './IconGlyph.vue'

defineProps<{ label: string; description: string }>()
const button = ref<HTMLButtonElement | null>(null)
const visible = ref(false)
const trigger = window.matchMedia('(hover: hover)').matches ? 'hover' : 'click'
const popperOptions = computed(() => {
  // 以弹窗正文为边界，让靠边的提示自动调整位置。
  const boundary = button.value?.closest('.dialog-body') ?? 'clippingParents'
  const options = { boundary, padding: 8 }
  return {
    modifiers: [
      { name: 'flip', options },
      { name: 'preventOverflow', options },
    ],
  }
})

function showOnFocus() {
  if (button.value?.matches(':focus-visible')) visible.value = true
}

watch(visible, (isVisible, _, onCleanup) => {
  if (!isVisible) return
  // 说明打开时，Esc 优先收起说明，再交由原生弹窗处理下一次 Esc。
  const dialog = button.value?.closest('dialog')
  function dismiss(event: KeyboardEvent) {
    if (event.key !== 'Escape') return
    event.preventDefault()
    visible.value = false
  }
  dialog?.addEventListener('keydown', dismiss)
  onCleanup(() => dialog?.removeEventListener('keydown', dismiss))
})
</script>
