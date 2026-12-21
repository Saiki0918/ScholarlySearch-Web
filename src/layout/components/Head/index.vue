<template>
  <header id="navbar">
    <div class="navbar-left">
      <LeftTools />
    </div>
    <div class="navbar-right">
      <RightTools />
    </div>
  </header>
</template>
<script lang="ts" setup>
import LeftTools from './leftTools/index.vue'
import RightTools from './rightTools/index.vue'

defineOptions({
  name: 'Head',
})
</script>
<style lang="scss" scoped>
#navbar {
  display: flex;
  justify-content: space-between;
  height: var(--ml-navbar-height);
  padding: 0 24px;
  background: var(--ml-navbar-background-color);
  backdrop-filter: blur(16px);
  border-bottom: 1px solid var(--ml-navbar-border-color);
  box-shadow: var(--ml-navbar-box-shadow);
  .navbar-left {
    flex: 1;
    display: flex;
    justify-content: start;
  }
  .navbar-title {
    display: flex;
    justify-self: center;
    align-items: center;
    font-size: 20px;
    font-weight: 600;
  }
  .navbar-right {
    flex: 1;
    display: flex;
    justify-content: end;
    align-items: center;
    column-gap: 16px;
  }
}
.icon-box {
  display: flex;
  align-items: center;
  justify-content: center;
  column-gap: 8px;
}
</style>
