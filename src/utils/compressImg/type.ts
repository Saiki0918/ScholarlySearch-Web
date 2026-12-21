export type ImageOutputType = 'image/webp' | 'image/jpeg' | 'image/png'
// 单次编码尝试的记录，方便调试和调整压缩参数。
export interface CompressionDetail {
  quality: number
  size: number
  kb: number
  width: number
  height: number
  time: number
}
// 单次编码实际使用的 Canvas 尺寸。
export interface CanvasSize {
  width: number
  height: number
}
// 单次 Canvas 编码生成的候选图片。
export interface EncodedCandidate {
  blob: Blob
  quality: number
  width: number
  height: number
}
// 压缩配置
export interface CompressImageOptions {
  // 是否允许降级，默认 True
  downgrade?: boolean
  // 首选输出格式。浏览器不支持 WebP 时会自动降级为 JPEG。
  mimeType?: ImageOutputType
  /**
   * 编码质量设置
   * quality: 0-1，默认编码质量，maxQuality不传，这个则为maxQuality。默认 0.82。
   * maxQuality: 0-1，按目标大小压缩时允许的最高质量
   * minQuality: 0-1，按目标大小压缩时允许的最低质量
   */
  quality?: number
  maxQuality?: number
  minQuality?: number
  /**
   * 按目标大小压缩时的配置
   * targetSizeKB: 期望压缩到的文件大小，单位 KB，会尽量压到该值以下。
   * maxIteration: 质量搜索次数，值越大越慢，但结果越接近目标大小。（搜索指的是在 minQuality-maxQuality 范围内尝试不同质量编码，找到最接近目标大小的结果）
   * maxWidth: 输出图片的最大宽度。
   * maxHeight: 输出图片的最大高度。
   */
  targetSizeKB?: number
  maxIteration?: number
  maxWidth?: number
  maxHeight?: number
  /**
   * 按目标大小压缩时的尺寸缩小配置
   * resizeToTarget: 质量压缩达不到目标大小时，是否允许继续缩小图片尺寸。
   * maxResizeIteration: 仅靠质量无法达到 targetSizeKB 时，最多尝试缩小尺寸的次数。
   * minWidth: 自动缩小尺寸时允许的最小宽度。
   * minHeight: 自动缩小尺寸时允许的最小高度。
   */
  resizeToTarget?: boolean
  maxResizeIteration?: number
  minWidth?: number
  minHeight?: Number
  // 如果同尺寸压缩后反而更大，是否返回原始 Blob，默认 true
  preserveLarger?: boolean
  // 导出前填充透明像素，常用于不支持透明通道的 JPEG。
  backgroundColor?: string
}
// 压缩返回格式
export interface CompressImageResult {
  blob: Blob // 压缩后的 Blob
  quality: number
  beforeKB: number
  afterKB: number
  width: number
  height: number
  mimeType: string
  compressed: boolean
  detail: CompressionDetail[]
}
