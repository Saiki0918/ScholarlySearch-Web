// MD5 worker：由 hash.ts 通过动态 `import('./md5.worker?worker')` 加载，仅生产构建使用
import { createHandler } from '@/utils/webWork/workerHandler'
import { md5 } from 'js-md5'

let file: File | null = null

createHandler<{ start: number; end: number }>(
  async payload => {
    if (!file) throw new Error('worker not initialized with a file')
    const chunk = await file.slice(payload.start, payload.end).arrayBuffer()
    // js-md5 直接接受 ArrayBuffer，返回 hex 字符串
    return md5(chunk)
  },
  message => {
    if (message.type === 'init' && message.payload) {
      file = message.payload as File
      return true // 已消费，不按任务消息处理
    }
    return false
  },
)
