import { ElLoading } from 'element-plus'
import { log } from './log'

// 通过 Blob 数据生成 URL
export class BlobUrl {
  static createBlobUrl(blob: Blob) {
    try {
      return URL.createObjectURL(blob)
    } catch {
      return ''
    }
  }
  static revokeBlobUrl(url: string) {
    try {
      URL.revokeObjectURL(url)
    } catch {
      log.error(`Failed to revoke blob URL: ${url}`)
    }
  }
}

// 判断是否是 blob: 协议的临时地址（如 URL.createObjectURL 生成，页面重载后失效）
export function isBlobUrl(value: any): boolean {
  return typeof value === 'string' && value.startsWith('blob:')
}

// 接受后端返回的数据流导出文件
export function exportFile(fileData: Blob, filename: string) {
  const url = BlobUrl.createBlobUrl(fileData)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  BlobUrl.revokeBlobUrl(url)
}

// 通过 A 标签打开网页
export function openUrl(url: string, target: '_blank' | '_self' = '_blank') {
  const a = document.createElement('a')
  a.href = url
  a.target = target
  a.rel = 'noopener'
  a.click()
}
// 通过 A 标签下载文件
export function downloadFile(url: string, filename: string) {
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
}

// 复制文本到剪切板上
export async function copyText(text: string) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return await navigator.clipboard.writeText(text)
  } else {
    const textarea = document.createElement('textarea')
    textarea.value = text

    // 要求可见且不被遮挡
    textarea.style.position = 'fixed'
    textarea.style.top = '0'
    textarea.style.left = '-9999px'
    textarea.style.opacity = '0'

    document.body.appendChild(textarea)
    textarea.focus()
    textarea.select()
    try {
      document.execCommand('copy')
      return
    } catch (err) {
      log.error(`Failed to copy text: ${err}`)
      throw err
    } finally {
      document.body.removeChild(textarea)
    }
  }
}

// 判断当前dom的实际高度是否超过现在高度
export function exceed(el: HTMLElement | null, type: 'height' | 'width' = 'height') {
  if (!el) return false
  if (type === 'height') {
    return el.scrollHeight > el.clientHeight
  } else if (type === 'width') {
    return el.scrollWidth > el.clientWidth
  }
  return false
}

// 获取当前grid布局元素，一共有多少行
export function gridColumns(gridEl: HTMLElement) {
  const columns = window.getComputedStyle(gridEl).gridTemplateColumns
  return columns.split(' ').filter(Boolean).length
}

// 链接的解码与编码 encode: 编码 decode: 解码
export function encodeDecodeUrl(url: string, type: 'encode' | 'decode') {
  if (type === 'encode') {
    try {
      const decodedUrl = decodeURIComponent(url)
      // 如果解码后长度 < 原始长度 → 说明已编码（避免重复编码）
      if (decodedUrl.length < url.length) {
        url = encodeURIComponent(decodedUrl)
      } else {
        url = encodeURIComponent(url)
      }
    } catch {
      // 解码失败（如 URL 中含 % 但不是编码格式），直接编码
      url = encodeURIComponent(url)
    }
  } else if (type === 'decode') {
    url = decodeURIComponent(url)
  }
  return url
}

// 禁止缩放屏幕
export function preventZoom() {
  let viewportMeta: HTMLMetaElement | null = null
  let originalViewportContent = ''
  let lastTouchEnd = 0

  // 禁止鼠标滚轮缩放
  function preventWheelZoom(event: WheelEvent) {
    if (event.ctrlKey) {
      event.preventDefault()
    }
  }
  // 适配iOS Safari的双指缩放手势
  function preventGestureZoom(event: Event) {
    event.preventDefault()
  }
  // 禁止双击缩放
  function preventDoubleTapZoom(event: TouchEvent) {
    if (event.touches.length > 1) {
      event.preventDefault()
    }
  }
  // 禁止双击后继续缩放
  function preventDoubleTapEndZoom(event: TouchEvent) {
    const now = Date.now()
    if (now - lastTouchEnd < 300) {
      event.preventDefault()
    }
    lastTouchEnd = now
  }
  // 锁定或解锁页面缩放
  function setPageZoomLock(locked: boolean) {
    if (!viewportMeta) {
      viewportMeta = document.querySelector('meta[name="viewport"]')
    }

    if (locked) {
      if (viewportMeta) {
        if (!originalViewportContent) {
          originalViewportContent = viewportMeta.content
        }
        viewportMeta.content =
          'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no'
      }

      window.addEventListener('wheel', preventWheelZoom, { passive: false })
      document.addEventListener('gesturestart', preventGestureZoom, { passive: false })
      document.addEventListener('gesturechange', preventGestureZoom, { passive: false })
      document.addEventListener('gestureend', preventGestureZoom, { passive: false })
      document.addEventListener('touchstart', preventDoubleTapZoom, { passive: false })
      document.addEventListener('touchend', preventDoubleTapEndZoom, { passive: false })
      return
    }

    // 恢复原始viewport设置， 接触锁定
    if (viewportMeta && originalViewportContent) {
      viewportMeta.content = originalViewportContent
    }
    window.removeEventListener('wheel', preventWheelZoom)
    document.removeEventListener('gesturestart', preventGestureZoom)
    document.removeEventListener('gesturechange', preventGestureZoom)
    document.removeEventListener('gestureend', preventGestureZoom)
    document.removeEventListener('touchstart', preventDoubleTapZoom)
    document.removeEventListener('touchend', preventDoubleTapEndZoom)
  }
  return {
    setPageZoomLock,
  }
}
// 浮点数计算
export const Float = {
  // 获取小数位数
  digits(num: number): number {
    const str = num.toString()

    // 处理科学计数法
    if (str.includes('e-')) {
      const [, exponent] = str.split('e-')
      const decimal = str.split('.')[1]?.split('e')[0]?.length || 0
      return Number(exponent) + decimal
    }

    return str.split('.')[1]?.length || 0
  },

  // 转为整数
  toInteger(num: number, scale: number): number {
    return Math.round(num * scale)
  },

  add(a: number, b: number): number {
    const scale = 10 ** Math.max(this.digits(a), this.digits(b))

    return (this.toInteger(a, scale) + this.toInteger(b, scale)) / scale
  },

  sub(a: number, b: number): number {
    const scale = 10 ** Math.max(this.digits(a), this.digits(b))

    return (this.toInteger(a, scale) - this.toInteger(b, scale)) / scale
  },

  mul(a: number, b: number): number {
    const digits = this.digits(a) + this.digits(b)

    return (
      (Number(a.toString().replace('.', '')) * Number(b.toString().replace('.', ''))) / 10 ** digits
    )
  },

  div(a: number, b: number): number {
    const aDigits = this.digits(a)
    const bDigits = this.digits(b)

    const intA = Number(a.toString().replace('.', ''))
    const intB = Number(b.toString().replace('.', ''))

    return this.mul(intA / intB, 10 ** (bDigits - aDigits))
  },

  // 统一链式调用
  /**
   *totalWeight.value = calc(
   *  totalWeight.value,
   *  ['-', oldWeight],
   *  ['+', currentValue],
   *)
   * 99.99 - 33.33 + 33.33
   */
  calc(initial: number, ...operations: Array<[string, number]>) {
    return operations.reduce((result, [op, value]) => {
      switch (op) {
        case '+':
          return Float.add(result, value)
        case '-':
          return Float.sub(result, value)
        case '*':
          return Float.mul(result, value)
        case '/':
          return Float.div(result, value)
        default:
          return result
      }
    }, initial)
  },
}

// element-ui loading 全屏
export class Loading {
  static loadingInstance: any = null
  static showLoading() {
    Loading.loadingInstance = ElLoading.service({
      lock: true,
    })
  }
  static hideLoading() {
    if (Loading.loadingInstance) {
      Loading.loadingInstance.close()
      Loading.loadingInstance = null
    }
  }
}

// 日期转为YY-MM-DD格式
export function formatDate(date: Date): string {
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(date)
    .replace(/\//g, '-')
}

// 强制等待浏览器重绘
export function waitForPaint() {
  return new Promise<void>(resolve => {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => resolve())
    })
  })
}
