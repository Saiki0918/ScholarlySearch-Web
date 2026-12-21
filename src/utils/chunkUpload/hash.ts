/**
 * 文件 hash 计算（分片 md5 + MerkleTree 合成）工具
 *
 * - 生产构建：每个分片的 MD5 由 worker 池（内联 blob worker）并行计算，主线程不被阻塞；
 * - 开发模式：改为主线程逐片计算（原因见 calcFileHash 注释，dev 下无法创建合法 worker）。
 * - 所有分片 hash 用 MerkleTree 自底向上合成最终文件 hash：
 *     fileHash = merkleRoot( [md5(chunk0), md5(chunk1), ...] )
 *   奇数节点时最后一个节点复制一份参与配对。
 * - 分片 MD5 列表会一并返回：上传分片时带上各自的 md5，后端可逐片校验，
 *   且后端用同样的 Merkle 规则即可复算/校验文件 hash（秒传、断点续传的指纹基础）。
 */
import { md5 } from 'js-md5'
import { WorkerPool } from '@/utils/webWork'
import { DEFAULT_CHUNK_SIZE } from './type'
// MD5 worker：由 hash.ts 通过动态 `import('./md5.worker?worker')` 加载，仅生产构建使用
import Md5Worker from './md5.worker?worker'

export interface ChunkHashResult {
  fileHash: string // Merkle 根，作为整个文件的指纹
  chunkHashList: string[] // 每个分片的 md5，顺序与分片下标一致，供后端逐片校验
}

// worker 任务 payload：文件字节区间
interface Md5Task {
  start: number
  end: number
}

// 把分片 hash 列表合成 Merkle 根（hex 字符串两两拼接后再 md5）
export function merkleRoot(leaves: string[]): string {
  if (leaves.length === 0) return md5('')
  let level = [...leaves]
  while (level.length > 1) {
    const next: string[] = []
    for (let i = 0; i < level.length; i += 2) {
      const left = level[i]!
      const right = level[i + 1] ?? level[i]! // 奇数个时最后一个复制一份
      // 输入是 hex 字符串拼接，js-md5 对字符串按 UTF-8 处理，极短，同步 md5 无压力
      next.push(md5(left + right))
    }
    level = next
  }
  return level[0]!
}

// 主线程逐片计算；arrayBuffer() 是异步的，每片之间会归还事件循环
async function hashOnMainThread(file: File, chunkSize: number): Promise<string[]> {
  const list: string[] = []
  for (let start = 0; start < file.size; start += chunkSize) {
    const end = Math.min(start + chunkSize, file.size)
    list.push(md5(await file.slice(start, end).arrayBuffer()))
  }
  return list
}

// worker 池并行计算：File 通过 initMessage 只传一次，之后任务只发字节区间
async function hashInWorkerPool(file: File, chunkSize: number): Promise<string[]> {
  const pool = new WorkerPool(() => new Md5Worker(), {
    initMessage: { type: 'init', payload: file },
  })
  try {
    const jobs: Promise<string>[] = []
    for (let start = 0; start < file.size; start += chunkSize) {
      const task: Md5Task = { start, end: Math.min(start + chunkSize, file.size) }
      jobs.push(pool.run<string>(task))
    }
    return await Promise.all(jobs)
  } finally {
    pool.destroy()
  }
}

/**
 * 多线程计算文件 hash：分片 md5 + MerkleTree 合成。
 * 分片大小必须与后续上传切片一致（默认同为 DEFAULT_CHUNK_SIZE），否则前后端对不上。
 *
 * dev 下走主线程：
 *   Chrome 要求 worker 脚本与创建它的页面同源，否则 worker 构造失败并杀掉渲染进程
 *   （RESULT_CODE_KILLED_BAD_MESSAGE）。Vite dev server 永远把 worker 编译成
 *   http://localhost:8080/... 的地址（dev 不打包，?worker&inline 也不生效），
 *   而扩展页面是 chrome-extension:// 协议，必然跨源；只有生产构建才真正内联成 blob:。
 */
export async function calcFileHash(
  file: File,
  chunkSize: number = DEFAULT_CHUNK_SIZE,
): Promise<ChunkHashResult> {
  const chunkHashList = import.meta.env.DEV
    ? await hashOnMainThread(file, chunkSize)
    : await hashInWorkerPool(file, chunkSize)
  // const chunkHashList = await hashInWorkerPool(file, chunkSize)
  // 空文件没有分片，用文件名+大小兜底
  const fileHash = chunkHashList.length
    ? merkleRoot(chunkHashList)
    : md5(`${file.name}:${file.size}`)
  return { fileHash, chunkHashList }
}
