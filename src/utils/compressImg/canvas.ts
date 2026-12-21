import type { CompressionDetail, ImageOutputType, CanvasSize } from './type'
import { toKB } from './utils'
export class CanvasTools {
  // 指定canvas的尺寸和背景色绘制图片，返回绘制后的canvas
  protected static drawImage(
    image: HTMLImageElement,
    size: CanvasSize,
    mimeType: ImageOutputType,
    backgroundColor?: string,
  ) {
    const canvas = document.createElement('canvas')
    canvas.width = size.width
    canvas.height = size.height

    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D context is not available')

    // JPEG 不支持透明通道，因此绘制前需要先填充透明区域。
    if (mimeType === 'image/jpeg' || backgroundColor) {
      ctx.fillStyle = backgroundColor || '#fff'
      ctx.fillRect(0, 0, size.width, size.height)
    }

    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(image, 0, 0, size.width, size.height)

    return canvas
  }
  // 利用 Canvas 将图像编码为指定格式的 Blob
  protected static canvasToBlob(
    canvas: HTMLCanvasElement,
    mimeType: ImageOutputType,
    quality: number,
  ) {
    return new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        blob => {
          if (!blob) {
            reject(new Error(`Canvas failed to encode ${mimeType}`))
            return
          }
          resolve(blob)
        },
        mimeType,
        quality,
      )
    })
  }
  // 编码一个候选结果，并把质量、体积、尺寸、耗时写入 detail。
  private static async encodeCandidate(
    canvas: HTMLCanvasElement,
    mimeType: ImageOutputType,
    quality: number,
    detail: CompressionDetail[],
  ) {
    const start = Date.now()
    const blob = await this.canvasToBlob(canvas, mimeType, quality)
    const currentQuality = Number(quality.toFixed(4))

    detail.push({
      quality: currentQuality,
      size: blob.size,
      kb: toKB(blob.size),
      width: canvas.width,
      height: canvas.height,
      time: Date.now() - start,
    })

    return {
      blob,
      quality: currentQuality,
      width: canvas.width,
      height: canvas.height,
    }
  }
  /**
   * 找到在指定质量范围内，最接近目标体积的候选结果
   * - 如果没有目标体积，或者 最高质量的结果 <= 目标体积  则直接返回最高质量的结果
   * - 如果目标体积过小，则返回最低质量的结果
   * - 否则使用二分法寻找不超过目标体积的最高质量候选结果
   */
  protected static async findBestCandidate(
    canvas: HTMLCanvasElement,
    mimeType: ImageOutputType,
    options: {
      minQuality: number
      maxQuality: number
      targetBytes: number | undefined
      maxIteration: number
    },
    detail: CompressionDetail[],
    orginalSize: number, // 原始图片的字节大小，如果压缩后比原始图片大，则直接返回原始图片
  ) {
    const maxCandidate = await this.encodeCandidate(canvas, mimeType, options.maxQuality, detail)

    // 没有目标体积时只按最高质量编码一次；多数浏览器也会忽略 PNG 的质量参数。
    if (
      !options.targetBytes ||
      maxCandidate.blob.size <= options.targetBytes ||
      mimeType === 'image/png'
    ) {
      return maxCandidate
    }

    const minCandidate = await this.encodeCandidate(canvas, mimeType, options.minQuality, detail)

    // 最低质量仍然过大时，后续交给尺寸缩小逻辑继续处理
    if (minCandidate.blob.size > options.targetBytes || minCandidate.blob.size > orginalSize)
      return minCandidate

    let best = minCandidate
    let low = options.minQuality
    let high = options.maxQuality

    // 使用二分法寻找不超过目标体积的最高质量候选结果
    for (let i = 0; i < options.maxIteration; i++) {
      const quality = (low + high) / 2
      const candidate = await this.encodeCandidate(canvas, mimeType, quality, detail)

      if (candidate.blob.size <= options.targetBytes) {
        best = candidate
        low = quality
      } else {
        high = quality
      }

      if (Math.abs(high - low) < 0.005) break
    }

    return best
  }
}
