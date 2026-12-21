<template>
  <!-- <svg-icon name="clarity:bars-line" class="icon" />
  <svg-icon name="material-symbols:arrow-back-ios-new" class="icon" /> -->
  <template v-for="(item, index) in tools" :key="index">
    <template v-if="item.component">
      <component :is="item.component" v-bind="componentProps(item.componentProps)" />
    </template>
    <ml-common-icon
      v-else
      :ref="el => setToolIconRef(el, index)"
      :show-popover="item.showPopover"
      :tooltip="item.tooltip"
      :disabled="item.disabed ?? false"
      :trigger="_window._globalStore.isMobile ? 'click' : 'hover'"
      :trigger-ref-class="item.triggerRefClass"
      :popover-contents="iconPopover(item.popoverContents)"
      @btn-click="() => (item.fn ? item.fn() : null)">
      <template #trigger>
        <div class="icon-box">
          <svg-icon v-if="item.icon" :name="item.icon" class="icon" />
          <span v-if="item.text" v-html="item.text" />
        </div>
      </template>
    </ml-common-icon>
  </template>
  <!-- <Avatar /> -->
</template>
<script lang="ts" setup>
// import Avatar from '../components/Avatar.vue'
import { _window } from '@/global'
import { rightTools, type iconItemType } from './tools'
import { computed, ref } from 'vue'

const tools = computed<iconItemType>(() => {
  const routeTools = (rightTools[_window.route.meta.rightTools as string] as iconItemType) || []
  return routeTools
})
const toolIconRefs = ref<any[]>([])
function setToolIconRef(el: any, index: number) {
  toolIconRefs.value[index] = el
}

function iconPopover(popoverContents: any) {
  return typeof popoverContents === 'function' ? popoverContents() : popoverContents
}

function componentProps(componentProps: any) {
  return typeof componentProps === 'function' ? componentProps() : componentProps
}
</script>
<style lang="scss" scoped>
.icon-box {
  display: flex;
  align-items: center;
  justify-content: center;
  column-gap: 8px;
  span {
    font-size: 14px;
  }
}
</style>
