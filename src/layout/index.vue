<template>
  <div class="ml-content-box">
    <Head />
    <main ref="mainContainerRef" id="ml-main" class="ml-main">
      <slot />
    </main>
  </div>
</template>
<script lang="ts" setup>
import Head from './components/Head/index.vue'
</script>
<style lang="scss" scoped>
.ml-content-box {
  --sidebar-width: 0px;
  position: fixed;
  top: 0;
  bottom: 0;
  left: 0;
  right: 0;
  box-sizing: border-box;
  overflow: hidden;
  background: var(--ml-bg-body);
  transition:
    margin 0.25s ease-in-out,
    box-shadow 0.25s ease-in-out,
    border-radius 0.25s ease;
  .ml-main {
    --ml-main-height: calc(100vh - var(--ml-navbar-height));
    position: relative;
    inset: 0;
    // padding-top: 32px;
    // padding-left: var(--ml-sidebar-padding-left);
    height: var(--ml-main-height);
    overflow: auto;
    // scrollbar-gutter: stable;
  }
}
</style>
