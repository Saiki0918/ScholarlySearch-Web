/**
 * 前端分片上传工具
 *
 * 整体流程：
 *  1. 计算整个文件的 hash（见 hash.ts，大文件抽样计算）
 *  2. 请求后端"初始化"接口，拿到 uploadId + 已存在的分片列表（用于秒传/断点续传）
 *     - 后端如果命中秒传会直接返回 finished，整个流程提前结束
 *  3. 将文件按 chunkSize 切片，过滤掉后端已有的分片，只上传缺失部分
 *  4. 分片按并发池上传（默认 3 路），单片失败自动重试，全部完成后调用"合并"接口
 *
 * 后端约定（需要服务端提供三个接口，字段可按实际协议调整）：
 *  - init:    { fileHash, fileName, fileSize, chunkSize } -> { uploadId, uploadedChunks: number[], finished?: boolean, url?, filename? }
 *  - chunk:   FormData { uploadId, chunkIndex, file }     -> { ok }
 *  - merge:   { uploadId, fileHash, fileName }            -> { url, filename }
 */
import { log } from '@/utils/log'
import { calcFileHash } from './hash'
import { splitFile, runPool, sleep } from './utils'
import {
  type ChunkUploadOptions,
  DEFAULT_CHUNK_SIZE,
  DEFAULT_CONCURRENCY,
  DEFAULT_CHUNK_RETRY,
  DEFAULT_RETRY_DELAY,
} from './type'

export { calcFileHash, merkleRoot } from './hash'
export type { ChunkUploadOptions, InitResult } from './type'

/**
 * 分片上传主入口。返回最终文件地址；失败抛出最后一个错误。
 */
export async function chunkUpload(
  file: File,
  options: ChunkUploadOptions,
): Promise<{ url: string; filename: string }> {
  const chunkSize = options.chunkSize ?? DEFAULT_CHUNK_SIZE // 分片大小
  const concurrency = options.concurrency ?? DEFAULT_CONCURRENCY // 并发数
  const chunkRetry = options.chunkRetry ?? DEFAULT_CHUNK_RETRY // 单片最大重试次数
  const retryDelay = options.retryDelay ?? DEFAULT_RETRY_DELAY // 重试基础间隔（指数退避）

  const { fileHash, chunkHashList } = await calcFileHash(file, chunkSize)
  if (options.shouldCancel?.()) throw new Error('upload canceled')

  const chunks = splitFile(file, chunkSize)
  const init = await options.initRequest({
    fileHash,
    chunkHashList,
    fileName: file.name,
    fileSize: file.size,
    chunkSize,
    totalChunks: chunks.length,
  })

  // 秒传：后端已有同 hash 文件，直接返回
  if (init.finished) {
    options.onProgress?.(100)
    return { url: init.url ?? '', filename: init.filename ?? file.name }
  }

  try {
    // 断点续传：跳过后端已存在的分片
    const uploadedSet = new Set(init.uploadedChunks ?? [])
    const pending = chunks.filter(chunk => !uploadedSet.has(chunk.index))
    const total = chunks.length
    let done = uploadedSet.size

    const reportProgress = () =>
      options.onProgress?.(Math.min(100, Math.round((done / total) * 100)))
    reportProgress()

    const tasks = pending.map(chunk => async () => {
      if (options.shouldCancel?.()) throw new Error('upload canceled')
      let lastErr: unknown
      for (let attempt = 0; attempt <= chunkRetry; attempt++) {
        try {
          await options.chunkRequest({
            uploadId: init.uploadId,
            chunkIndex: chunk.index,
            chunk: chunk.blob,
          })
          done++
          reportProgress()
          return
        } catch (err) {
          lastErr = err
          log.warn(
            `chunk ${chunk.index} upload failed (attempt ${attempt + 1}/${chunkRetry + 1}): ${err}`,
            'ChunkUpload',
          )
          if (attempt < chunkRetry) await sleep(retryDelay * 2 ** attempt)
        }
      }
      throw lastErr instanceof Error ? lastErr : new Error(`chunk ${chunk.index} upload failed`)
    })

    await runPool(tasks, concurrency)

    const merged = await options.mergeRequest({
      uploadId: init.uploadId,
      fileHash,
    })
    options.onProgress?.(100)
    return { url: merged.url, filename: merged.filename }
  } catch (err) {
    // 失败/取消：通知后端放弃该会话并清理已传分片（fire-and-forget，不阻塞调用方收尾）。
    // 若想保留断点续传现场供下次重试，可不传 abortRequest。
    void options.abortRequest?.({ uploadId: init.uploadId }).catch(e => {
      log.warn(`abort upload session failed: ${e}`, 'ChunkUpload')
    })
    throw err
  }
}
