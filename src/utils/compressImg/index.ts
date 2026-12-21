import { CanvasTools } from './canvas'
import type {
  CompressImageOptions,
  CompressImageResult,
  CompressionDetail,
  CanvasSize,
  EncodedCandidate,
  ImageOutputType,
} from './type'
import {
  getTargetSize,
  loadImage,
  normalizeInteger,
  normalizeNumber,
  replaceImageExtension,
  toKB,
} from './utils'

export class ImgCompressor extends CanvasTools {
  private static DEFAULT_QUALITY = 0.82
  private static DEFAULT_MIN_QUALITY = 0.62
  private static DEFAULT_MAX_ITERATION = 7
  private static DEFAULT_MAX_RESIZE_ITERATION = 4
  private static DEFAULT_MIN_SIDE = 320
  // 检测当前浏览器是否支持通过 Canvas 编码 Webp
  static browserCheckWebp() {
    try {
      if (typeof document === 'undefined') return false
      const canvas = document.createElement('canvas')
      return canvas.toDataURL('image/webp').startsWith('data:image/webp')
    } catch {
      return false
    }
  }

  // 将图片 Blob 压缩为指定格式的 Blob，返回压缩后的 Blob 和相关信息
  static async compressImage(
    imageBlob: Blob,
    options: CompressImageOptions = {},
  ): Promise<CompressImageResult> {
    const targeType = options.mimeType || 'image/webp'
    const outputType = this.normalizeOutputType(targeType)
    if (options.mimeType === 'image/webp' && outputType !== 'image/webp' && !options.downgrade)
      return Promise.reject(new Error('Browser does not support WebP and downgrade is disabled.'))

    // options 参数格式校验
    const {
      maxQuality,
      minQuality,
      maxIteration,
      maxResizeIteration,
      resizeToTarget,
      preserveLarger,
      targetBytes,
    } = this.normalizeOptions(options)
    const detail: CompressionDetail[] = []
    // 获取原始图片的尺寸和目标尺寸
    const image = await loadImage(imageBlob)
    const originalSize = {
      width: image.naturalWidth || image.width,
      height: image.naturalHeight || image.height,
    }
    // 计算目标大小的字节数
    let canvasSize = getTargetSize(image, options)
    let candidate: EncodedCandidate | null = null

    // 先尝试只降低质量；如果仍达不到 targetSizeKB，再按比例缩小尺寸。
    for (let resizeIndex = 0; resizeIndex <= maxResizeIteration; resizeIndex++) {
      const canvas = this.drawImage(image, canvasSize, outputType, options.backgroundColor)
      candidate = await this.findBestCandidate(
        canvas,
        outputType,
        {
          minQuality,
          maxQuality,
          targetBytes,
          maxIteration,
        },
        detail,
        imageBlob.size,
      )

      // 如果没有目标体积，或者 压缩后比原图大则直接返回原图，或者不需要按尺寸缩小，则直接返回当前候选结果
      if (
        !targetBytes ||
        candidate.blob.size <= targetBytes ||
        candidate.blob.size > imageBlob.size || // 压缩后比原图大则直接返回原图
        !resizeToTarget
      )
        break

      const nextSize = this.getNextSize(canvasSize, targetBytes, candidate.blob.size, options)
      // 如果下一轮的尺寸和当前尺寸相同，则不再继续缩小尺寸，避免无限循环
      if (nextSize.width === canvasSize.width && nextSize.height === canvasSize.height) break
      canvasSize = nextSize
    }

    if (!candidate) throw new Error('Image compression failed')

    // 同尺寸压缩后如果反而更大，默认保留原图，避免无意义地增大文件。
    const resized =
      candidate.width !== originalSize.width || candidate.height !== originalSize.height
    const shouldUseOriginal = preserveLarger && !resized && candidate.blob.size >= imageBlob.size
    const resultBlob = shouldUseOriginal ? imageBlob : candidate.blob

    return {
      blob: resultBlob,
      quality: shouldUseOriginal ? 1 : candidate.quality,
      beforeKB: toKB(imageBlob.size),
      afterKB: toKB(resultBlob.size),
      width: shouldUseOriginal ? originalSize.width : candidate.width,
      height: shouldUseOriginal ? originalSize.height : candidate.height,
      mimeType: resultBlob.type || outputType,
      compressed: resultBlob.size < imageBlob.size,
      detail,
    }
  }

  // 上传场景辅助方法：压缩 File，并生成匹配输出格式的文件名和 type。
  static async fileToCompress(file: File, options: CompressImageOptions = {}) {
    const result = await this.compressImage(file, {
      ...options,
      preserveLarger: options.preserveLarger ?? false,
    })

    return new File([result.blob], replaceImageExtension(file.name, result.mimeType), {
      type: result.mimeType,
      lastModified: Date.now(),
    })
  }

  private static normalizeOutputType(type: ImageOutputType) {
    if (type === 'image/webp' && !this.browserCheckWebp()) return 'image/jpeg'
    return type
  }
  // options 参数格式处理
  private static normalizeOptions(options: CompressImageOptions) {
    // 将质量参数限制在浏览器接受的 0 到 1 范围内
    const maxQuality = normalizeNumber(
      options.maxQuality ?? options.quality,
      this.DEFAULT_QUALITY,
      0,
      1,
    )
    // 将质量参数限制在浏览器接受的 0 到 maxQuality 范围内
    const minQuality = normalizeNumber(options.minQuality, this.DEFAULT_MIN_QUALITY, 0, maxQuality)
    // 将迭代次数 >= 1
    const maxIteration = normalizeInteger(options.maxIteration, this.DEFAULT_MAX_ITERATION, 1)
    // 将尺寸缩小迭代次数 >= 0
    const maxResizeIteration = normalizeInteger(
      options.maxResizeIteration,
      this.DEFAULT_MAX_RESIZE_ITERATION,
      0,
    )
    const targetSizeKB = normalizeNumber(options.targetSizeKB, 0, 0)
    const targetBytes = targetSizeKB > 0 ? targetSizeKB * 1024 : undefined
    const resizeToTarget = options.resizeToTarget ?? Boolean(targetBytes)
    const preserveLarger = options.preserveLarger ?? true
    return {
      maxQuality,
      minQuality,
      maxIteration,
      maxResizeIteration,
      resizeToTarget,
      preserveLarger,
      targetBytes,
    }
  }
  // 当质量压缩无法达到目标体积时，估算下一轮更小的 Canvas 尺寸。
  private static getNextSize(
    size: CanvasSize,
    targetBytes: number,
    currentBytes: number,
    options: CompressImageOptions,
  ) {
    const minWidth = normalizeInteger(options.minWidth, this.DEFAULT_MIN_SIDE, 1)
    const minHeight = normalizeInteger(options.minHeight, this.DEFAULT_MIN_SIDE, 1)
    const scale = Math.max(0.72, Math.min(0.92, Math.sqrt(targetBytes / currentBytes) * 0.96))
    const width = Math.max(minWidth, Math.floor(size.width * scale))
    const height = Math.max(minHeight, Math.floor(size.height * scale))

    if (width >= size.width && height >= size.height) return size
    return { width, height }
  }
}
