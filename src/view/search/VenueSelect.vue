<template>
  <ElSelect
    v-model="value"
    class="venue-select"
    :aria-label="label"
    :disabled="disabled"
    :empty-values="emptyValues"
    :show-arrow="false"
    :offset="6"
    :fallback-placements="['top-start', 'bottom-end', 'top-end']"
    :popper-options="popperOptions"
    :popper-class="'venue-select-menu venue-select-menu--' + (tone ?? 'journal')"
    :popper-style="menuTheme"
    @visible-change="syncMenuTheme">
    <slot />
  </ElSelect>
</template>

<script setup lang="ts" generic="T extends string | number">
import { ElSelect } from 'element-plus'
import { ref } from 'vue'
import './venue-select.scss'

defineProps<{ label: string; disabled?: boolean; tone?: 'journal' | 'conference' }>()
const value = defineModel<T>({ required: true })
const menuTheme = ref<Record<string, string>>({})

// 空字符串是排序或筛选的有效默认选项。
const emptyValues = [null, undefined]
// 弹层由 Element Plus 挂到页面顶层，避免目录与筛选面板裁剪。
const popperOptions = {
  strategy: 'fixed' as const,
  modifiers: [{ name: 'preventOverflow', options: { padding: 8 } }],
}

function syncMenuTheme(visible: boolean) {
  if (!visible) return
  const workspace = document.querySelector('.search-workspace')
  if (!workspace) return

  // 弹层不在工作台的 DOM 内，打开时同步当前主题的颜色与字体。
  const style = getComputedStyle(workspace)
  menuTheme.value = {
    '--menu-surface': style.getPropertyValue('--surface'),
    '--menu-ink': style.getPropertyValue('--ink'),
    '--menu-rule': style.getPropertyValue('--rule'),
    '--menu-shadow': style.getPropertyValue('--shadow'),
    '--menu-journal': style.getPropertyValue('--journal'),
    '--menu-conference': style.getPropertyValue('--conference'),
    fontFamily: style.fontFamily,
    colorScheme: style.colorScheme,
  }
}
</script>
