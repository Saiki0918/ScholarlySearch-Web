<template>
  <div class="notfound">
    <svg-icon
      :name="`${props.svgIcon && props.svgIcon.length > 0 ? props.svgIcon : '404'}`"
      class="icon" />
    <div class="content">
      <h1>{{ props.code }}</h1>
      <div
        class="desc"
        v-html="
          props.desc && props.desc.length > 0 ? props.desc : '抱歉，您访问的页面不存在'
        "></div>
      <el-button v-if="showHomeBtn" type="primary" @click="goBack">
        {{ `${props.autoBack ? `${data.countdown} 秒后，` : '点击'}` }}返回首页
      </el-button>
    </div>
  </div>
</template>
<script lang="ts" setup>
import SvgIcon from '@/components/SvgIcon/index.vue'
import { onBeforeRouteLeave } from 'vue-router'
import { onMounted, ref } from 'vue'
import { _window } from '../src/global.ts'
import { rootPath } from './router/router.ts'

const props = withDefaults(
  defineProps<{
    desc?: string
    autoBack?: boolean
    code?: number | string
    customBackFn?: Function
    svgIcon?: string
    showHomeBtn?: boolean
  }>(),
  {
    autoBack: true,
    code: 404,
    showHomeBtn: true,
  },
)

const data = ref<{
  inter: NodeJS.Timeout | null
  countdown: number
}>({
  inter: null,
  countdown: 5,
})

onBeforeRouteLeave(() => {
  if (!props.autoBack) return
  clearInterval(data.value.inter!)
})

onMounted(() => {
  if (!props.autoBack) return
  data.value.inter = setInterval(() => {
    data.value.countdown--
    if (data.value.countdown === 0) {
      clearInterval(data.value.inter!)
      goBack()
    }
  }, 1000)
})

function goBack() {
  if (props.customBackFn) {
    props.customBackFn()
    return
  }
  _window.router.replace(rootPath)
}
</script>
<style lang="scss" scoped>
.notfound {
  --ml-bg: var(--ml-bg-white);
  --ml-h1: var(--ml-text-color-primary);
  --ml-desc: var(--ml-text-color-secondary);

  display: flex;
  align-items: center;
  justify-content: center;
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  right: 0;
  background-color: var(--ml-bg);
  .icon {
    width: max(400px, 40vw);
    height: max(400px, 40vh);
  }
  .content {
    max-width: max(400px, 40vw);
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    h1 {
      margin: 0;
      font-size: 72px;
      color: var(--ml-h1);
    }
    .desc {
      margin: 20px 0 30px;
      font-size: 20px;
      color: var(--ml-desc);
    }
  }
}
</style>
