<template>
  <component :is="as ?? 'span'" :class="['metadata-pill', tone ? 'metadata-pill--' + tone : '']">
    <slot />
  </component>
</template>

<script setup lang="ts">
defineProps<{ tone?: 'accent' | 'success' | 'neutral'; as?: 'span' | 'button' }>()
</script>

<style lang="scss" scoped>
// 使用外层主题颜色，独立使用时也有默认颜色。
.metadata-pill {
  --icon-size: 12px;

  display: inline-flex;
  box-sizing: border-box;
  align-items: center;
  gap: 5px;
  max-width: 100%;
  min-height: 23px;
  padding: 2px 9px;
  border: 1px solid var(--rule, #e0e0e9);
  border-radius: 999px;
  color: var(--muted, #626174);
  background: color-mix(in srgb, var(--wash, #f3f2f8) 65%, var(--surface, #fff));
  overflow-wrap: anywhere;
  font-size: 11px;
  font-weight: 600;
  line-height: 1.4;
}

.metadata-pill--accent {
  --pill-accent: var(--record-accent, var(--accent, #635092));

  color: var(--pill-accent);
  border-color: color-mix(in srgb, var(--pill-accent) 22%, var(--rule, #e0e0e9));
  background: color-mix(in srgb, var(--pill-accent) 10%, var(--surface, #fff));
}

.metadata-pill--success {
  color: var(--success, #286947);
  border-color: color-mix(in srgb, var(--success, #286947) 22%, var(--rule, #e0e0e9));
  background: color-mix(in srgb, var(--success, #286947) 8%, var(--surface, #fff));
}
</style>
