import Request from './request.ts'
import InitServeConfig from '../../../config/index.ts'
import { log } from '@/utils/log'

const NODE_ENV = InitServeConfig.getEnv()
const httpUrl = InitServeConfig.getHttpUrl()

const envHit = NODE_ENV && Object.prototype.hasOwnProperty.call(httpUrl, NODE_ENV)

export const _baseURL = (envHit && httpUrl[NODE_ENV] ? httpUrl[NODE_ENV] : httpUrl['development'])!

export const request = new Request().request

// 请求队列，保证同一时间唯一key只有一个请求在进行
export class RequestQueue {
  private static requestMap: Map<string, Promise<any>> = new Map()
  // 单个请求最长允许占用队列的时间，超时后自动释放，避免死锁/悬挂导致后续同 key 请求永远等待
  private static readonly maxHoldTime = 5 * 60 * 1000

  static async request<T>(key: any, fn: () => Promise<T>): Promise<T> {
    const mapKey = String(key)
    const pending = this.requestMap.get(mapKey)
    if (pending) {
      return pending as Promise<T>
    }
    const promise = fn().finally(() => {
      // 只删自己登记的那条，避免误删后续同 key 的新请求
      if (this.requestMap.get(mapKey) === promise) {
        this.requestMap.delete(mapKey)
      }
    })
    this.requestMap.set(mapKey, promise)
    const timer = setTimeout(() => {
      if (this.requestMap.get(mapKey) === promise) {
        this.requestMap.delete(mapKey)
        log.warn(`RequestQueue key "${mapKey}" timed out and was released.`, 'RequestQueue')
      }
    }, this.maxHoldTime)
    promise.finally(() => clearTimeout(timer))
    return promise
  }
}
