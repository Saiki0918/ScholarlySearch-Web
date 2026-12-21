import { _window } from '@/global'
import { setRAFTimeout } from '../loash'
import { nextTick } from 'vue'

/**
 * @description 滚动懒加载中间件封装
 * @author yotomum_ml
 * @date 2024-06-17
 * @example
# 初始化
const rollingLazyLoad = new RollingLazyLoad(<HTMLElement>, () => {
  onUnmounted(() => {
    rollingLazyLoad.clear()
  })
})
# 注册滚动到底部的回调事件
rollingLazyLoad.register(requestAgain)
# 判断是否屏幕已经布满 customFull 自己判断是否布满的逻辑
# grid布局的卡片，使用自定义的判断逻辑不能很好满足 ui 呈现效果
# 默认布满逻辑只判断了是否出现了滚动条
await rollingLazyLoad.isFull(() => {
  if (total < bookmarkData.total) {
    // 判断是否出现滚动条（即数据未布满屏幕）且 总数未超出
    ++page.pageIndex
    getBookmarkData()
  }
}, customFull)
 */

// 滚动懒加载中间件封装
export class RollingLazyLoad {
  private $el: HTMLElement
  private responseFn: Function | null = null // 注册加载事件
  private dealing: boolean = false
  private THROTTLE = 200
  private ListenerOptions: AddEventListenerOptions = {
    capture: _window.isMobile,
    passive: true,
  }
  private handleScrollEvent = this.handleScroll.bind(this)

  constructor(targetEl: HTMLElement, callback?: Function) {
    if (!targetEl)
      throw new Error(`targetEl is ${targetEl}. Please make sure it is the correct element`)
    this.$el = targetEl
    this.responseFn = null
    if (this.isHtmldom()) {
      window.addEventListener('scroll', this.handleScrollEvent, this.ListenerOptions)
    }
    this.$el.addEventListener('scroll', this.handleScrollEvent, this.ListenerOptions)
    callback && callback()
  }

  private isHtmldom() {
    // 判断是不是 document.documentElement
    return this.$el === document.documentElement
  }

  // 注册滚动回调事件
  register(fn: Function) {
    this.responseFn = fn
  }

  // 是否屏幕已经布满
  private filling: (() => Promise<void>) | null = null
  async isFull(callback: Function, customFull?: () => boolean): Promise<void> {
    // 已经有一条补齐循环在跑：本次是它内部触发的重入调用，直接返回，避免自我递归。
    if (this.filling) return await this.filling()
    this.filling = async () => {
      // 留给屏幕渲染时间
      await nextTick()
      await new Promise<void>(_resolve => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => _resolve())
        })
      })
      if (this.$el.scrollHeight <= this.$el.clientHeight) {
        if (!customFull || customFull()) {
          await Promise.resolve(callback())
        }
      }
    }
    try {
      return await this.filling()
    } finally {
      this.filling = null
    }
  }

  // 滚动逻辑处理
  handleScroll() {
    // console.log('e', e)
    if (this.dealing) return
    this.dealing = true
    setRAFTimeout(async () => {
      // console.log('触发滚动事件')
      const consumeContain = this.$el.clientHeight + this.$el.scrollTop
      const totallContain = this.$el.scrollHeight * 0.8
      if (consumeContain >= totallContain) {
        if (this.responseFn) {
          await Promise.resolve(this.responseFn())
        }
      }
      this.dealing = false
    }, this.THROTTLE)
  }

  // 注销滚动逻辑
  clear() {
    this.responseFn = null
    this.$el.removeEventListener('scroll', this.handleScrollEvent, this.ListenerOptions)
    if (this.isHtmldom()) {
      window.removeEventListener('scroll', this.handleScrollEvent, this.ListenerOptions)
    }
  }
}
