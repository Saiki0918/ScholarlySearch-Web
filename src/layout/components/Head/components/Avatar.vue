<template>
  <ml-common-icon
    ref="extensionRef"
    :show-popover="showPopover"
    :tooltip="isLogin ? '' : '用户登录'"
    popover-box-class="popover-avatar-box"
    :popover-contents="popoverContents"
    @btn-click="() => !isLogin && login()">
    <template #trigger>
      <svg-icon v-if="!isLogin" name="uiw:user" class="icon" />
      <el-avatar v-else class="avatar" :src="userStore.userInfo.avatar">
        <svg-icon name="uiw:user" class="icon" />
      </el-avatar>
    </template>
    <template #topContent>
      <div class="popover-box-top">
        <div class="avatar-box">
          <img class="avatar" :src="userStore.userInfo.avatar" />
          <span>{{ userStore.userInfo.name }}</span>
        </div>
      </div>
      <ml-divider />
    </template>
    <template #endContent>
      <ml-listbox-item icon="lucide:file-output" color="danger" @click="loginOut">
        退出登录
      </ml-listbox-item>
    </template>
  </ml-common-icon>
</template>
<script lang="ts" setup>
defineOptions({
  name: 'Avatar',
})

import { computed, ref } from 'vue'
import { UserStore } from '@/store'
import { _window } from '@/global'
const userStore = UserStore()

const showPopover = ref(true)
const isLogin = computed(() => _window._globalStore.isLogin)
const popoverContents = [
  {
    showDivider: true,
    popoverItems: [],
  },
]
// 登录
async function login() {
  // await userStore.login()
}
// 登出
async function loginOut() {
  showPopover.value = false
  // await userStore.loginOut()
  showPopover.value = true
}
</script>
<style lang="scss">
.popover-avatar-box {
  --ml-avatar-popover-width: 120px;
  width: var(--ml-avatar-popover-width);
}
</style>
<style lang="scss" scoped>
.avatar {
  --ml-avatar-width: 32px;
  --ml-avatar-height: 32px;
  --ml-avatar-bg: var(--ml-text-color-bg);
  background: var(--ml-avatar-bg);
  width: var(--ml-avatar-width);
  height: var(--ml-avatar-height);
  border-radius: 50%;
  object-fit: cover;
  color: currentcolor;
}
.popover-box-top {
  padding: 8px 0 2px;
  .avatar-box {
    display: flex;
    align-items: center;
    column-gap: 10px;
    span {
      flex: 1;
      @include utils-ellipsis();
    }
  }
}
</style>
