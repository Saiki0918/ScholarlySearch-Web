import { createVNode, isVNode, render, type VNode } from 'vue'
import type { PopconfirmProps } from './type'
import { typeCheck } from '@/utils/types'
import popconfirm from './index.vue'

export class MlPopconfirm {
  static messageInstance = new Map<VNode, (_res: any) => void>()
  static renderMlPopconfirm(props: PopconfirmProps | string | VNode) {
    let options: PopconfirmProps = {}
    if (typeCheck(props, 'string') || isVNode(props)) {
      options.body = props as string
    } else {
      options = props as PopconfirmProps
    }

    const action = (action: boolean, vnode: VNode) => {
      const vm = MlPopconfirm.messageInstance.get(vnode)!
      if (options.callback) {
        options.callback(action)
      } else {
        vm(action)
      }
      MlPopconfirm.messageInstance.delete(vnode)
    }

    return new Promise(resolve => {
      const container = document.createElement('div')
      const vnode = createVNode(popconfirm, {
        ...options,
        onCancel: () => {
          // 取消回调
          action(false, vnode)
        },
        onSubmit: () => {
          // 确认回调
          action(true, vnode)
        },
        onClose: () => {
          // 点击遮罩外面关闭弹窗
          options.close?.()
        },
        onDestroy: () => {
          render(null, container)
        },
      })
      render(vnode, container)
      vnode.component?.exposed?.open()
      MlPopconfirm.messageInstance.set(vnode, resolve)
    })
  }
}
