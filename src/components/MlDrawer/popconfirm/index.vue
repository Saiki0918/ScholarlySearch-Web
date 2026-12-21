<template>
  <ml-drawer
    v-model="visible"
    :model-width="props.width"
    :model-min-width="props.minWidth"
    :close-on-click-modal="props.closeOnClickModal"
    @close="emit('close')"
    @closed="emit('destroy')">
    <template #header>
      <h3 class="header">{{ props.title }}</h3>
    </template>
    <template v-if="isVNode(body)">
      <component :is="body" />
    </template>
    <template v-else>
      <p v-if="!props.renderUseHTMLString">{{ props.body }}</p>
      <p v-else v-html="props.body" />
    </template>
    <template #footer>
      <el-button
        v-if="props.showCancel"
        :type="props.footerOptions.cancelButType ?? 'default'"
        plain
        class="footer-button"
        @click="onCancel">
        <svg-icon
          v-if="props.footerOptions.cancelIcon"
          :name="props.footerOptions.cancelIcon"
          class="icon" />
        {{ props.footerOptions.cancelText }}
      </el-button>
      <el-button
        :type="props.footerOptions.submintButType ?? 'primary'"
        class="footer-button"
        @click="onSubmit">
        <svg-icon
          v-if="props.footerOptions.submitIcon"
          :name="props.footerOptions.submitIcon"
          class="icon" />
        {{ props.footerOptions.submitText }}
      </el-button>
    </template>
  </ml-drawer>
</template>
<script lang="ts" setup>
defineOptions({ name: 'MlPopconfirm' })
import { isVNode, ref } from 'vue'
import type { PopconfirmProps } from './type'
const visible = ref(false)
const emit = defineEmits(['cancel', 'submit', 'destroy', 'close'])
const props = withDefaults(defineProps<PopconfirmProps>(), {
  width: 'auto',
  minWidth: '300px',
  closeOnClickModal: false,
  title: '提示',
  renderUseHTMLString: false,
  showCancel: true,
  footerOptions: () => ({
    cancelText: '再想想',
    cancelIcon: '',
    cancelButType: 'default',
    submitText: '确 认',
    submitIcon: '',
    submintButType: 'primary',
  }),
  body: '',
})

function onCancel() {
  visible.value = false
  emit('cancel')
}
function onSubmit() {
  visible.value = false
  emit('submit')
}
defineExpose({
  open: () => {
    visible.value = true
  },
})
</script>
<style lang="scss" scoped>
.header {
  flex: 1;
  font-size: 20px;
  font-weight: 600;
  margin: 0;
  display: flex;
  justify-content: center;
}
.footer-button {
  height: 40px;
  font-size: 14px;
  border-radius: 12px;
  padding: 0 16px;
  width: 50%;
  .icon {
    margin-right: 8px;
    font-size: 20px;
    width: 20px;
    height: 20px;
  }
}
</style>
