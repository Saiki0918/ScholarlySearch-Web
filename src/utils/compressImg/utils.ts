// 标准化数字值，确保其在指定范围内，如果不是有效数字则返回默认值。
export function normalizeNumber(
  value: unknown,
  defaultValue: number,
  min = -Infinity,
  max = Infinity,
): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return defaultValue
  }
  return Math.min(max, Math.max(min, value))
}
// 标准化整数值，确保其在指定范围内，如果不是有效整数则返回默认值。
export function normalizeInteger(value: unknown, fallback: number, min = 0): number {
  return Math.floor(normalizeNumber(value, fallback, min))
}

// 将字节转换为 KB，并保留较稳定的两位小数，方便日志和 UI 展示。
export function toKB(size: number) {
  return Number((size / 1024).toFixed(2))
}

// 将 Blob 加载成 Image 元素
export function loadImage(imageBlob: Blob) {
  // 仅在浏览器环境下运行
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    throw new Error('Image compression only works in a browser environment')
  }

  return new Promise<HTMLImageElement>((resolve, reject) => {
    const imageUrl = URL.createObjectURL(imageBlob)
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => {
      URL.revokeObjectURL(imageUrl)
      resolve(image)
    }
    image.onerror = () => {
      URL.revokeObjectURL(imageUrl)
      reject(new Error('Image load failed'))
    }
    image.src = imageUrl
  })
}

// 在保持原图宽高比的前提下，计算首次绘制到 Canvas 的尺寸
export function getTargetSize(
  originalSize: { width: number; height: number },
  options: { maxWidth?: number; maxHeight?: number },
): { width: number; height: number } {
  const { width: sourceWidth, height: sourceHeight } = originalSize
  const maxWidth = options.maxWidth && options.maxWidth > 0 ? options.maxWidth : sourceWidth
  const maxHeight = options.maxHeight && options.maxHeight > 0 ? options.maxHeight : sourceHeight
  const scale = Math.min(maxWidth / sourceWidth, maxHeight / sourceHeight, 1)

  return {
    width: Math.max(1, Math.round(sourceWidth * scale)),
    height: Math.max(1, Math.round(sourceHeight * scale)),
  }
}

// 将最终 Blob 转成 Data URL，可直接提供给<img src=xx>使用。
export async function blobToDataURL(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      typeof reader.result === 'string'
        ? resolve(reader.result)
        : reject(new Error('Failed to read blob as data URL'))
    }
    reader.onerror = () => reject(reader.error || new Error('Failed to read blob'))
    reader.readAsDataURL(blob)
  })
}

// 根据最终 MIME 类型生成匹配的文件名后缀。
export function replaceImageExtension(filename: string, mimeType: string) {
  const extension = mimeType === 'image/jpeg' ? 'jpg' : mimeType.split('/')[1] || 'webp'
  const baseName = filename.replace(/\.[^.]+$/, '')
  return `${baseName}.${extension}`
}
