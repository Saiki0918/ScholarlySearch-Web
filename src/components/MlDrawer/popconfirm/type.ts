import type { VNode } from 'vue'

export type PopconfirmProps = {
  width?: string // 弹窗宽度
  minWidth?: string // 弹窗最小宽度
  closeOnClickModal?: boolean // 是否点击遮罩层关闭
  title?: string
  body?: string | VNode
  renderUseHTMLString?: boolean // 是否将 body 作为 HTML 字符串 渲染
  footerOptions?: {
    cancelText?: string
    cancelIcon?: string
    cancelButType?: 'primary' | 'success' | 'info' | 'warning' | 'danger' | 'default' // 取消按钮类型，默认为 default
    submitText?: string
    submitIcon?: string
    submintButType?: 'primary' | 'success' | 'info' | 'warning' | 'danger' | 'default' // 确认按钮类型，默认为 primary
  }
  showCancel?: boolean // 是否显示取消按钮
  callback?: (_flag: boolean) => void // 回调函数，参数为 true 代表点击了确认，false 代表点击了取消
  close?: () => void // 关闭弹窗的函数
  appendTo?: HTMLElement // 插入位置
}
