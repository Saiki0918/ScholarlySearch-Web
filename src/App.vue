<template>
  <Layout ref="layoutRef">
    <router-view v-slot="{ Component, route }">
      <component :is="Component" :key="route.fullPath" />
    </router-view>
  </Layout>
</template>
<script lang="ts" setup>
import Layout from '@/layout/index.vue'
</script>
