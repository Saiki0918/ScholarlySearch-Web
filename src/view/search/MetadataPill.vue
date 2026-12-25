<template>
  <span :class="['metadata-pill', tone ? 'metadata-pill--' + tone : '']"><slot /></span>
</template>

<script setup lang="ts">
defineProps<{ tone?: 'accent' | 'success' | 'neutral' }>()
</script>
