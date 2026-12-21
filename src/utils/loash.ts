/**
 * 利用 AnimationFrame 实现的 setRAFTimeout
 * @param callback 回调函数
 * @param delay 延迟时间（毫秒）(可选)
 */
export function setRAFTimeout(callback: Function, delay?: number) {
  let start: number | null = null
  const _delay = delay ? delay : 0
  let timerId: number | null = null
  let cancelled = false

  function timeout() {
    if (cancelled) return
    timerId = requestAnimationFrame((timestamp: number) => {
      if (start === null) throw Error('Start is null')
      const elapsed = timestamp - start

      if (elapsed > _delay) {
        callback()
        timerId = null
      } else {
        timeout()
      }
    })
  }
  const timeoutFn = () => {
    if (start === null) {
      start = performance.now()
    }
    timeout()
  }

  timeoutFn.cancel = () => {
    cancelled = true
    if (timerId !== null) {
      cancelAnimationFrame(timerId)
      timerId = null
    }
  }

  requestAnimationFrame(timeoutFn)
  return timeoutFn
}

/**
 * 利用 requestAnimationFrame 实现的 setInterval
 * @param callback 要周期执行的函数
 * @param params 补充条件 leading: 立即开始 delay: 延迟开始
 */
export function setRAFInterval<T extends (..._args: any[]) => void>(
  callback: Function,
  params: { delay?: number; leading?: boolean },
) {
  if (typeof callback !== 'function') throw new TypeError('callback must be a function')

  let intervalId: number | null = null
  let lastTime: number | null = null
  let cancelled = false
  const _delay = params.delay ? params.delay : 0

  function interval(args?: Parameters<T>) {
    if (cancelled) return
    intervalId = requestAnimationFrame(async (timestamp: number) => {
      if (lastTime === null) throw Error('Start is null')
      const elapsed = timestamp - lastTime
      if (elapsed >= _delay) {
        await callback(args)
        lastTime = timestamp
      }
      // 未达到延迟时间，继续调度
      interval(args)
    })
  }

  const intervalFn = async (...args: Parameters<T>) => {
    if (params.leading && intervalId === null) {
      // 立马执行
      await callback(...args)
    }
    if (lastTime === null) {
      lastTime = performance.now()
    }
    interval(args)
  }

  intervalFn.cancel = () => {
    cancelled = true
    if (intervalId !== null) {
      cancelAnimationFrame(intervalId)
      intervalId = null
    }
  }

  return intervalFn
}

/**
 * 利用 AnimationFrame 实现的 throttle 节流函数 和 防抖函数
 * @param callback 执行函数
 * @param params 补充条件 leading: 立即开始 delay: 延迟开始
 * @returns
 */
export function throttleRAF<T extends (..._args: any[]) => void>(
  callback: T,
  params: { leading?: boolean; delay?: number },
) {
  let throttleId: number | null = null
  let start: number | null = null
  const _delay = params.delay ? params.delay : 0

  const resetThrottle = (cancel: boolean, args?: Parameters<T>) => {
    if (throttleId) {
      cancelAnimationFrame(throttleId)
      throttleId = null
    }
    if (cancel) return
    throttleId = requestAnimationFrame((timeStamp: number) => {
      if (start === null) throw Error('Start is null')
      const elapsed = timeStamp - start

      if (elapsed > _delay) {
        // console.log('执行 resetThrottle')
        args && callback(...args)
        start = timeStamp
      } else {
        // 如果未达到延迟时间，重新调度
        resetThrottle(false, args)
      }
    })
  }

  const throttleFn = () => {}

  // 外部主动调用的 cancel 方法
  throttleFn.cancel = () => {
    resetThrottle(true)
    start = null
  }

  // 防抖
  throttleFn.debounce = (...args: Parameters<T>) => {
    if (params.leading && throttleId === null) {
      // 立马执行
      callback(...args)
    }
    start = performance.now()
    resetThrottle(false, args)
  }

  return throttleFn
}
