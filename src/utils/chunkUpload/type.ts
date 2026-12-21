// 分片上传相关的共享类型与默认配置
export interface InitResult {
  uploadId: string
  uploadedChunks: number[] // 后端已存在的分片下标，用于断点续传跳过
  finished?: boolean // 秒传命中时为 true，此时无需再传分片
  url?: string // finished 为 true 时后端直接返回的最终文件信息
  filename?: string
}

export interface ChunkUploadOptions {
  // 初始化接口：上报文件信息，返回 uploadId 与已上传分片（秒传时直接返回结果）
  initRequest: (_data: {
    fileHash: string // 文件唯一标识
    chunkHashList: string[] // 每个分片的 md5，顺序与分片下标一致，供后端逐片校验
    fileName: string // 文件名
    fileSize: number // 文件大小
    chunkSize: number // 分片大小
    totalChunks: number // 总分片数
  }) => Promise<InitResult>
  // 分片上传接口：单片失败会重试，chunkHash 为该分片 md5 供后端校验
  chunkRequest: (_data: { uploadId: string; chunkIndex: number; chunk: Blob }) => Promise<void>
  // 合并接口：所有分片上传完成后通知后端合并
  mergeRequest: (_data: {
    uploadId: string
    fileHash: string
  }) => Promise<{ url: string; filename: string; [key: string]: any }>
  chunkSize?: number // 分片大小，默认 2MB
  concurrency?: number // 并发上传数，默认 3（公网带宽有限时不宜过大）
  chunkRetry?: number // 单个分片最大重试次数，默认 3
  retryDelay?: number // 重试基础间隔（毫秒），按次数指数退避，默认 1000
  onProgress?: (_percent: number) => void // 进度回调，0-100
  shouldCancel?: () => boolean // 是否取消上传，返回 true 时中断流程并抛出异常
  abortRequest?: (_data: { uploadId: string }) => Promise<void> // 放弃上传接口：通知后端清理该会话已传分片
}

export const DEFAULT_CHUNK_SIZE = 2 * 1024 * 1024 // 2MB
export const DEFAULT_CONCURRENCY = 3
export const DEFAULT_CHUNK_RETRY = 3
export const DEFAULT_RETRY_DELAY = 1000
