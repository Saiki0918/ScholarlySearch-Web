<template>
  <component :is="icons[name]" class="ui-icon" aria-hidden="true" focusable="false" />
</template>

<script setup lang="ts">
import ArrowDown from '~icons/lucide/arrow-down'
import ArrowLeft from '~icons/lucide/arrow-left'
import ArrowRight from '~icons/lucide/arrow-right'
import BookOpenText from '~icons/lucide/book-open-text'
import Bookmark from '~icons/lucide/bookmark'
import BookmarkCheck from '~icons/lucide/bookmark-check'
import CalendarDays from '~icons/lucide/calendar-days'
import ChartColumnIncreasing from '~icons/lucide/chart-column-increasing'
import Check from '~icons/lucide/check'
import ChevronDown from '~icons/lucide/chevron-down'
import ChevronLeft from '~icons/lucide/chevron-left'
import ChevronRight from '~icons/lucide/chevron-right'
import Circle from '~icons/lucide/circle'
import CircleDot from '~icons/lucide/circle-dot'
import Copy from '~icons/lucide/copy'
import Database from '~icons/lucide/database'
import Download from '~icons/lucide/download'
import ExternalLink from '~icons/lucide/external-link'
import FileText from '~icons/lucide/file-text'
import History from '~icons/lucide/history'
import LibraryBig from '~icons/lucide/library-big'
import ListFilter from '~icons/lucide/list-filter'
import LoaderCircle from '~icons/lucide/loader-circle'
import Moon from '~icons/lucide/moon'
import RefreshCw from '~icons/lucide/refresh-cw'
import RotateCcw from '~icons/lucide/rotate-ccw'
import Search from '~icons/lucide/search'
import Sun from '~icons/lucide/sun'
import Tag from '~icons/lucide/tag'
import Trash from '~icons/lucide/trash'
import X from '~icons/lucide/x'

// 构建时打包选用的 Lucide 图标，检索界面不依赖运行时图标服务。
const icons = {
  'arrow-down': ArrowDown,
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  'book-open-text': BookOpenText,
  bookmark: Bookmark,
  'bookmark-check': BookmarkCheck,
  'calendar-days': CalendarDays,
  'chart-column-increasing': ChartColumnIncreasing,
  check: Check,
  'chevron-down': ChevronDown,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  circle: Circle,
  'circle-dot': CircleDot,
  copy: Copy,
  database: Database,
  download: Download,
  'external-link': ExternalLink,
  'file-text': FileText,
  history: History,
  'library-big': LibraryBig,
  'list-filter': ListFilter,
  'loader-circle': LoaderCircle,
  moon: Moon,
  'refresh-cw': RefreshCw,
  'rotate-ccw': RotateCcw,
  search: Search,
  sun: Sun,
  tag: Tag,
  trash: Trash,
  x: X,
}

defineProps<{ name: keyof typeof icons }>()
</script>
