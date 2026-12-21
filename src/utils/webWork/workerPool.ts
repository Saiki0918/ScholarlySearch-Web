/**
 * Worker 池：N 个 worker 并行处理任务，按"最短队列"分发。
 *
 * 用法：
 *   const pool = new WorkerPool(
 *     () => new Worker(new URL('./xxx.worker.ts', import.meta.url), { type: 'module' }),
 *     { size: 4, initMessage: { type: 'init', payload: file } },
 *   )
 *   const results = await Promise.all(ranges.map(r => pool.run<string>(r)))
 *   pool.destroy()
 *
 * 适合分片哈希这类"一批同构任务"的场景：File 只在 initMessage 里传一次，
 * 每个任务只发字节区间等小参数，多个 worker 真正并行计算。
 */
import type { WorkerPoolOptions, TaskType } from './type'
import { WorkerClient } from './workerClient'

// 默认池大小：跟随核心数，2~4 个（避免和上传请求等业务抢资源）
export function defaultPoolSize(): number {
  return Math.min(4, Math.max(2, (navigator.hardwareConcurrency || 4) - 1))
}

export class WorkerPool {
  private clients: WorkerClient[] = []
  private queueLengths: number[] = []

  constructor(create: () => Worker, options: WorkerPoolOptions = {}) {
    const size = options.size ?? defaultPoolSize()
    this.clients = Array.from({ length: size }, () => new WorkerClient(create, options))
    this.queueLengths = this.clients.map(() => 0)
  }

  async run<T = unknown>(payload: unknown, type?: TaskType): Promise<T> {
    // 选队列最短的 worker
    let target = 0
    for (let i = 1; i < this.queueLengths.length; i++) {
      if (this.queueLengths[i]! < this.queueLengths[target]!) target = i
    }
    this.queueLengths[target]!++
    return this.clients[target]!.run<T>(payload, type).finally(() => {
      this.queueLengths[target]!--
    })
  }

  destroy(): void {
    this.clients.forEach(client => client.destroy())
    this.clients = []
    this.queueLengths = []
  }
}
