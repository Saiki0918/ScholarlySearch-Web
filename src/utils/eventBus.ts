type EventHandler = (..._args: any[]) => void | Promise<any> | any
export type EventBusEvent = string | symbol

// 简单的事件总线实现
export class EventBus {
  private static events = new Map<EventBusEvent, EventHandler[]>()

  // 绑定发送事件（添加订阅）
  static $on(event: EventBusEvent, fn: EventHandler) {
    const fns = this.events.get(event) ?? []
    fns.push(fn)
    this.events.set(event, fns)
  }
  // 发送收事件（发布订阅）
  static async $emit(event: EventBusEvent, ...arg: any): Promise<any> {
    let fns = EventBus.events.get(event)
    if (!fns || fns.length === 0) return
    const results = []
    for (let fn of fns) {
      const res = await fn(...arg)
      results.push(res)
    }
    return results.length === 1 ? results[0] : results
  }
  // 清除事件（删除订阅）
  static $off(event: EventBusEvent, fn: EventHandler | null = null) {
    let fns = EventBus.events.get(event)
    if (!fns || fns.length === 0) return
    if (!fn) {
      EventBus.events.delete(event)
      return
    }
    let index = fns.indexOf(fn)
    if (index !== -1) {
      fns.splice(index, 1)
    }
    if (fns.length === 0) {
      EventBus.events.delete(event)
    } else {
      EventBus.events.set(event, fns)
    }
  }
}
