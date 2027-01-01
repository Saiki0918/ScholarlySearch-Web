<template>
  <form class="catalog-form" :aria-label="kind + '筛选'" @submit.prevent="emit('apply')">
    <slot />
    <MetadataPill
      as="button"
      type="button"
      tone="accent"
      class="filter-disclosure"
      :aria-expanded="advancedOpen"
      :aria-controls="advancedId"
      @click="advancedOpen = !advancedOpen">
      <IconGlyph name="list-filter" />
      更多筛选
      <IconGlyph name="chevron-down" class="disclosure-icon" />
    </MetadataPill>
    <div class="filter-actions">
      <button class="quiet-button" type="button" @click="emit('reset')">
        <IconGlyph name="rotate-ccw" />
        重置
      </button>
      <button class="apply-button" type="submit">
        <IconGlyph name="list-filter" />
        筛选{{ kind }}
      </button>
    </div>
    <div :id="advancedId" class="filter-advanced" :data-open="advancedOpen" :inert="!advancedOpen">
      <div class="filter-advanced-content" @invalid.capture="revealInvalidField">
        <slot name="advanced" />
      </div>
    </div>
    <slot name="feedback" />
  </form>
</template>

<script setup lang="ts">
import { nextTick, ref, useId } from 'vue'
import MetadataPill from '@/components/MetadataPill/index.vue'
import IconGlyph from './IconGlyph.vue'

defineProps<{ kind: '期刊' | '会议' }>()
const emit = defineEmits<{ apply: []; reset: [] }>()

const advancedId = useId()
const advancedOpen = ref(false)

// 收起时保留已填写的值。校验失败时先打开面板，再定位有问题的字段。
async function revealInvalidField(event: Event) {
  if (advancedOpen.value || !(event.target instanceof HTMLInputElement)) return
  const field = event.target
  event.preventDefault()
  advancedOpen.value = true
  await nextTick()
  field.reportValidity()
}
</script>
