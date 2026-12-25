<template>
  <router-view v-slot="{ Component, route }">
    <component :is="Component" v-if="route.meta.standalone" :key="route.fullPath" />
    <Layout v-else-if="Component">
      <component :is="Component" :key="route.fullPath" />
    </Layout>
  </router-view>
</template>
<script lang="ts" setup>
import Layout from '@/layout/index.vue'
</script>
