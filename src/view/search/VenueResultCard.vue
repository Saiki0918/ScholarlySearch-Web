<template>
  <button class="result-card venue-card" type="button" aria-haspopup="dialog" @click="emit('open')">
    <span class="venue-card-header">
      <span class="badge-set venue-card-labels"><slot name="labels" /></span>
      <span class="venue-card-arrow"><IconGlyph name="chevron-right" /></span>
    </span>
    <span class="venue-card-heading">
      <strong class="result-card-title">{{ title }}</strong>
      <span v-if="year" class="venue-card-year">{{ year }}</span>
    </span>
    <span v-if="subtitle" class="venue-card-subtitle">{{ subtitle }}</span>
    <span class="badge-set venue-card-footer"><slot /></span>
  </button>
</template>

<script setup lang="ts">
import IconGlyph from './IconGlyph.vue'

defineProps<{ title: string; subtitle?: string; year?: number }>()
const emit = defineEmits<{ open: [] }>()
</script>
