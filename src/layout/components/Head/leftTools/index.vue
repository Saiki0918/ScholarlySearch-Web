<template>
  <div class="left-tools">
    <Logo />
  </div>
</template>
<script lang="ts" setup>
import Logo from '../components/Logo.vue'
</script>
<style lang="scss" scoped>
.left-tools {
  display: flex;
  align-items: center;
  column-gap: 8px;
  span {
    display: flex;
    align-items: center;
  }
}
</style>
