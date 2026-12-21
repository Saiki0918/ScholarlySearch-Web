<template>
  <teleport :to="appendTo">
    <transition
      name="ml-drawer-fade"
      @before-enter="emit('open')"
      @after-enter="emit('opened')"
      @after-leave="emit('closed')">
      <div
        v-show="visible"
        class="ml-modal-drawer"
        :class="`${props.modalClass ?? ''} ${appendTo === 'body' ? 'to-body' : ''}`"
        @click.self="onModalClick">
        <slot name="model">
          <div
            class="ml-drawer"
            :class="[props.direction, props.modelClass ?? '']"
            :style="coreStyle">
            <header class="ml-drawer__header" :class="props.headerClass">
              <slot name="header">
                <button class="btn cancel" @click.stop="cancel">
                  {{ props.headerOptions.cancelText }}
                </button>
                <div class="title">{{ props.title }}</div>
                <button class="btn confirm" @click.stop="confirm">
                  {{ props.headerOptions.confirmText }}
                </button>
              </slot>
            </header>
            <div class="ml-drawer__body">
              <slot />
            </div>
            <div v-if="$slots.footer" class="ml-drawer__footer">
              <slot name="footer" />
            </div>
          </div>
        </slot>
      </div>
    </transition>
  </teleport>
</template>
<script lang="ts" setup>
import { computed, type CSSProperties } from 'vue'

defineOptions({ name: 'MlDrawer' })
const props = withDefaults(
  defineProps<{
    style?: CSSProperties
    modalClass?: string
    headerClass?: string | string[]
    closeOnClickModal?: boolean
    direction?: 'ltr' | 'rtl' | 'ttb' | 'btt' | 'center'
    modelClass?: string
    modelWidth?: string
    modelMinWidth?: string
    headerOptions?: {
      cancelText?: string
      confirmText?: string
    }
    title?: string
    appendTo?: HTMLElement | 'body'
  }>(),
  {
    closeOnClickModal: true,
    headerOptions: () => ({
      cancelText: '取消',
      confirmText: '保存',
    }),
    title: '',
    appendTo: 'body',
    direction: 'center',
  },
)
const coreStyle = computed(() => ({
  width: props.modelWidth ? props.modelWidth : '',
  minWidth: props.modelMinWidth ? props.modelMinWidth : '',
  ...props.style,
}))
// closed: 关闭后触发 close: 关闭时触发 open: 打开前触发 opened 打开后触发 confirm: 确认时触发 cancel: 取消时触发
const emit = defineEmits(['open', 'opened', 'close', 'closed', 'confirm', 'cancel'])
const visible = defineModel<boolean>({ default: true })
function onModalClick() {
  if (props.closeOnClickModal) {
    visible.value = false
    emit('close')
  }
}
function confirm() {
  visible.value = false
  emit('confirm')
}
function cancel() {
  visible.value = false
  emit('cancel')
}
</script>
<style lang="scss" scoped>
$directions: (ltr, rtl, ttb, btt);

.ml-modal-drawer {
  --ml-drawer-bg-mask: rgb(0 0 0 / 25%);
  --ml-drawer-bg-white: #fff;
  --ml-drawer-shadow-dialog1: 0 20px 60px rgb(0 0 0 / 18%);
  --ml-drawer-shadow-dialog2: 0 4px 12px rgb(0 0 0 / 8%);
  --ml-drawer-border: rgb(0 0 0 / 6%);
  --ml-drawer-text-color: #111;
  --ml-drawer-text-color-cancel: rgb(0 0 0 / 55%);
  --ml-drawer-text-color-confirm: rgb(61 120 255);

  position: absolute;
  inset: 0;
  background: var(--ml-drawer-bg-mask);
  backdrop-filter: blur(6px);
  &.to-body {
    position: fixed;
  }
}
.ml-drawer {
  width: min(720px, 92vw);
  max-width: 92vw;
  // height: min(560px, 78vh);
  border-radius: 22px;
  background: var(--ml-drawer-bg-white);
  box-shadow: var(--ml-drawer-shadow-dialog1), var(--ml-drawer-shadow-dialog2);
  overflow: hidden;

  position: absolute;
  transform: translateY(-50%) translateX(-50%);
  &.center {
    top: 50%;
    left: 50%;
  }
  @each $direction in $directions {
    &.#{$direction} {
      @if $direction == ltr {
        right: 0;
        top: 50%;
        transform: translateY(-50%);
        height: 100%;
        border-radius: 0 22px 22px 0;
      }

      @if $direction == rtl {
        left: 0;
        top: 50%;
        transform: translateY(-50%);
        height: 100%;
        border-radius: 22px 0 0 22px;
      }

      @if $direction == ttb {
        width: 100%;
        top: 0;
        left: 50%;
        transform: translateX(-50%);
        border-radius: 0 0 22px 22px;
      }

      @if $direction == btt {
        width: 100%;
        bottom: 0;
        left: 50%;
        transform: translateX(-50%);
        border-radius: 22px 22px 0 0;
      }
    }
  }
}
.ml-drawer__header {
  height: 54px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 16px 0 16px;
  border-bottom: 1px solid var(--ml-drawer-border);
  .title {
    flex: 1;
    text-align: center;
    font-size: 20px;
    font-weight: 600;
    color: var(--ml-drawer-text-color);
    letter-spacing: 0.5px;
  }
  .btn {
    border: 0;
    background: transparent;
    font-size: 16px;
    padding: 8px 10px;
    cursor: pointer;

    &.cancel {
      color: var(--ml-drawer-text-color-cancel);
      &:hover {
        font-weight: 600;
      }
    }
    &.confirm {
      color: var(--ml-drawer-text-color-confirm);

      &:hover {
        font-weight: 600;
      }
    }
  }
}
.ml-drawer__body {
  padding: 20px;
}
.ml-drawer__footer {
  padding: 16px 20px;
  display: flex;
}
</style>
<style lang="scss" scoped>
$directions: (ltr, rtl, ttb, btt);

.ml-drawer-fade {
  &-enter-active,
  &-leave-active {
    transition: all 0.15s cubic-bezier(0.645, 0.045, 0.355, 1);
  }

  &-enter-from,
  &-enter-active,
  &-enter-to,
  &-leave-from,
  &-leave-active,
  &-leave-to {
    overflow: hidden !important;
  }

  &-enter-from,
  &-leave-to {
    background-color: transparent !important;
  }

  &-enter-from,
  &-leave-to {
    @each $direction in $directions {
      .#{$direction} {
        @if $direction == ltr {
          transform: translateX(-100%);
        }

        @if $direction == rtl {
          transform: translateX(100%);
        }

        @if $direction == ttb {
          transform: translateY(-100%);
        }

        @if $direction == btt {
          transform: translateY(100%);
        }
      }
    }
  }
}
</style>
