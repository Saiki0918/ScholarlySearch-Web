import { ref } from 'vue'
import { globalStore } from './store/store.global.ts'
import { log } from '@/utils/log.ts'

import { useRoute, type RouteLocationNormalizedLoaded, type Router } from 'vue-router'
import { MlStorage, type MlStorageInterface } from './utils/storage.ts'
/**
 * 全局变量类：用于定义全局变量
 * 1、auto-import插件配置后，可在文件内直接使用_window.xx直接使用变量
 * 2、也可通过import import { _window } from '@/global.ts' 导入
 */
class GlobalVar {
  _env: ImportMetaEnv | any
  _globalStore: any
  _log: any
  rootPath: string = '/'
  localStorage: MlStorageInterface = new MlStorage(localStorage)
  sessionStorage: MlStorageInterface = new MlStorage(sessionStorage)
  isMobile: boolean = false
  private _router: Router | null = null
  private currentRoute = ref<RouteLocationNormalizedLoaded | null>(null)
  private prevRoute: string[] = [] // 用于记录路由访问历史
  private readonly ROUTE_HISTORY_KEY = 'route-history'
  private saveHistory() {
    sessionStorage.setItem(this.ROUTE_HISTORY_KEY, JSON.stringify(this.prevRoute))
  }
  private loadHistory() {
    try {
      const value = sessionStorage.getItem(this.ROUTE_HISTORY_KEY)

      this.prevRoute = value ? JSON.parse(value) : []
    } catch {
      this.prevRoute = []
    }
  }
  private isBacking = false

  dynamicvar: { [key: string]: any } = {} // 代码里动态添加的全局变量

  /**
   * router 等效于 useRouter(), route 等效于 useRoute()
   * 区别：后者(useRoute、useRoute)只能在setup中使用, 前者任意地方可使用
   */
  get router(): Router {
    if (!this._router) {
      throw new Error('Router not initialized. Call init() first.')
    }
    return this._router
  }
  get route(): RouteLocationNormalizedLoaded {
    if (!this.currentRoute.value) {
      // 兜底处理
      this._log.warn('CurrentRoute get error.')
      return useRoute()
    }
    return this.currentRoute.value
  }
  back() {
    if (this.prevRoute.length > 0) {
      const lastRoute = this.prevRoute.pop()!
      this.saveHistory()
      this.isBacking = true
      this.router.replace(lastRoute)
    } else {
      // this.router.back()
      this.isBacking = true
      this.router.replace(this.rootPath) // 如果没有历史记录，直接返回首页
    }
  }

  init(router: Router, rootPath?: string) {
    this._env = import.meta.env
    this._globalStore = globalStore()
    this._log = log
    this._router = router
    this.rootPath = rootPath || '/'
    this._router.afterEach((to, _from, failure) => {
      if (failure) {
        if (this.isBacking) {
          // 回退失败，将路由重新加入历史记录
          this.prevRoute.push(to.fullPath)
          this.saveHistory()
          this.isBacking = false
        }
        return
      }
      if (!this.isBacking) {
        const fromPath = _from.fullPath
        const lastPrevRoute = this.prevRoute.at(-1)
        if (lastPrevRoute === to.fullPath) {
          // 如果当前路由是历史记录的最后一条，说明用户点击了浏览器的前进按钮
          this.prevRoute.pop()
          this.saveHistory()
        } else if (
          fromPath &&
          fromPath !== rootPath &&
          fromPath !== to.fullPath &&
          lastPrevRoute !== fromPath // 避免重复记录
        ) {
          this.prevRoute.push(fromPath)
          // 防止无限增长
          if (this.prevRoute.length > 50) {
            this.prevRoute.shift()
          }
          this.saveHistory()
        }
      } else {
        this.isBacking = false
      }
      this.currentRoute.value = to // 保持响应式
    })
    this.loadHistory()
  }

  /**
   * 设置全局变量
   * @param key 关键字
   * @param value 内容
   */
  setCustomVar(key: string, value: any) {
    this.dynamicvar[key] = value
  }

  getCustomVar(key: string) {
    if (Object.hasOwn(this.dynamicvar, key)) {
      return this.dynamicvar[key]
    } else {
      this._log.warn(`No set dynamicvar with ${key}`)
      return null
    }
  }
}

export const _window = new GlobalVar()

// 方便在全局使用_window.getCustomVar(xx)访问全局变量
export const WindowCustoomVar = {
  rollingLazyLoad: 'rollingLazyLoad', // 滚动懒加载
}
