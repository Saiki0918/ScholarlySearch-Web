<template>
  <ml-drawer
    v-model="showIconDialog"
    title="选取图标"
    style="width: 500px"
    @open="init"
    @closed="reset"
    @cancel="reset">
    <template #header>
      <el-tooltip content="选取随机图标" placement="top">
        <div class="refresh" @click.stop="onRefresh">
          <svg-icon name="ep:refresh" />
        </div>
      </el-tooltip>
      <div class="title">选取图标</div>
      <span @click.stop="showIconDialog = false">
        <svg-icon name="ep:close" class="close-icon" />
      </span>
    </template>
    <header class="container-header">
      <ml-search
        v-model="searchValue"
        placeholder="筛选 icon"
        @input="onSearch"
        @clear="onSearch" />
      <el-select
        v-model="iconType"
        popper-class="ml-select-popper"
        class="ml-select"
        @change="iconTypeChange">
        <el-option v-for="type in iconPrefix" :key="type" :value="type" :label="type" />
      </el-select>
    </header>
    <div v-loading="loading" ref="iconBoxRef" class="ml-icon-box">
      <template v-if="icons.length === 0 && !loading">
        <ml-empty icon="empty-icon" empty-text="没有找到相关图标哦～" class="empty" />
      </template>
      <template v-for="item in icons">
        <span
          class="icon"
          v-html="item.icon"
          :data-icon="item.name"
          @click.stop="selectIcon(item.name, item.icon)" />
      </template>
    </div>
    <template #footer>
      <el-pagination
        size="large"
        v-model:current-page="page.index"
        :page-size="page.pageSize"
        :pager-count="page.pageCount % 2 === 0 ? page.pageCount - 1 : page.pageCount"
        layout="prev, pager, next"
        :total="page.total"
        class="ml-pagination"
        @change="pageChange" />
    </template>
  </ml-drawer>
</template>
<script lang="ts" setup>
defineOptions({
  name: 'ml-icon-dialog',
})

import { iconData, type iconPrefixType, iconPrefix } from '@/service'
import { ref, reactive, nextTick } from 'vue'

const showIconDialog = defineModel<boolean>({ default: false })
const $emit = defineEmits(['selectIcon', 'randomIcon'])
const iconType = ref<iconPrefixType>('ph')
const page = reactive({
  index: 1,
  total: 0,
  pageSize: 70,
  pageCount: 5,
})
// 改变icon类型
async function iconTypeChange() {
  page.index = 1
  if (searchValue.value) {
    iconData.currentType = iconType.value
    await onSearch(searchValue.value)
  } else {
    await getIcons()
  }
}
// 选中icon
const selectedIcon = reactive({
  icon: '',
  svg: '',
})
function selectIcon(icon: string, svg: string) {
  // console.log('icon', icon)
  showIconDialog.value = false
  $emit('selectIcon', icon, svg)
}
// 改变页数
async function pageChange(currentPage: number, _pageSize: number) {
  page.index = currentPage
  await getIcons()
}

// 搜索
const searchValue = ref('')
async function onSearch(value: string | null | undefined) {
  try {
    loading.value = true
    resetData()
    if (!value) await getIcons()
    const flag = await iconData.searchIcons(value!)
    if (flag) {
      const res = await iconData.getIconsByPage(page.index, page.pageSize)
      icons.value = res
    }
  } finally {
    loading.value = false
  }
}

const icons = ref<{ icon: string; name: string }[]>([])
const loading = ref(false)
async function getIcons() {
  try {
    loading.value = true
    const flag = await iconData.getIconNames(iconType.value)
    page.total = iconData.total
    if (flag) {
      const res = await iconData.getIconsByPage(page.index, page.pageSize)
      icons.value = res
    }
  } finally {
    loading.value = false
  }
}
// 重置数据
function resetData() {
  page.index = 1
  page.total = 0
  icons.value.length = 0
}
// 重置搜索内容
const iconBoxRef = ref()
function reset() {
  searchValue.value = ''
  selectedIcon.icon = ''
  selectedIcon.svg = ''
}
async function init() {
  nextTick(() => {
    if (iconBoxRef.value) {
      iconBoxRef.value.scrollTop = 0
    }
  })
  if (icons.value.length !== 0 && page.index === 1) return
  page.index = 1
  await getIcons()
}
// 刷新图标
async function onRefresh() {
  $emit('randomIcon')
  showIconDialog.value = false
}
defineExpose({
  init: async () => {
    resetData()
    await init()
  },
})
</script>
<style lang="scss" scoped>
.refresh {
  cursor: pointer;
  width: 20px;
  height: 20px;
  &:hover {
    color: var(--ml-primary-base);
  }
}
.title {
  flex: 1;
  text-align: center;
  font-size: 20px;
  font-weight: 600;
  letter-spacing: 0.5px;
}
.close-icon {
  width: 20px;
  height: 20px;
  cursor: pointer;
  &:hover {
    color: var(--ml-danger-base);
  }
}
.container-header {
  display: flex;
  justify-content: space-between;
  column-gap: 8px;
  height: 40px;
  margin-bottom: 20px;
  .ml-select {
    --el-border-radius-base: 10px;
    border-radius: 12px;
    width: 140px;
    height: 100%;
  }
}
.empty {
  height: 100%;
  margin: 0 auto;
}

.ml-icon-box {
  display: flex;
  align-items: center;
  align-content: flex-start;
  flex-wrap: wrap;
  gap: 8px;
  overflow: auto;
  height: 384px;
  margin: 0 -10px;
  padding-left: 10px;
  cursor: pointer;
  .icon {
    display: block;
    width: 36px;
    height: 36px;
    padding: 6px;
    svg {
      width: 100%;
      height: 100%;
    }
  }
}
.ml-pagination {
  width: 100%;
  display: flex;
  justify-content: center;
}
</style>
