<template>
  <a id="logo" :href="to" target="_blank">
    <img :src="Logo" />
    <span v-if="_window.route.meta.showLogoTitle" class="title">{{ title }}</span>
  </a>
</template>
<script lang="ts" setup>
defineOptions({
  name: 'Logo',
})

import Logo from '@/assets/svg/logo.svg'
import { _window } from '@/global'
const title = _window._env.VITE_APP_TITLE
const to = _window._env.VITE_LOGO_TO
</script>
<style lang="scss" scoped>
#logo {
  --ml-logo-font-size: 16px;
  --ml-logo-font-weight: 500;
  --ml-logo-img-height: 35px;
  --ml-logo-img-width: 35px;

  display: flex;
  align-items: center;
  justify-content: center;
  column-gap: 16px;
  height: 100%;
  width: auto;
  font-size: var(--ml-logo-font-size);
  &:hover {
    opacity: 0.8;
  }
  img {
    height: var(--ml-logo-img-height);
    width: var(--ml-logo-img-width);
  }
  .title {
    font-weight: var(--ml-logo-font-weight);
    cursor: pointer;
  }
}
</style>
