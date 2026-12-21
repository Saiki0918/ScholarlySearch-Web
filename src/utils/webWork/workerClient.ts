/**
 * 单 worker 任务队列（一次一个任务）
 *
 * 用法：
 *   const client = new WorkerClient(
 *     () => new Worker(new URL('./xxx.worker.ts', import.meta.url), { type: 'module' }),
 *     { initMessage: { type: 'init', payload: file } },
 *   )
 *   const hash = await client.run({ start: 0, end: 1024 })
 *   client.destroy()
 *   // Vite 项目也可用 ?worker 导入：import XxxWorker from './xxx.worker?worker'; () => new XxxWorker()
 *
 * 约定：worker 收到的消息是 { taskId, type, payload }，回包是 { taskId, result } 或 { taskId, error }。
 * type 用于区分同一 worker 内的不同任务分支（taskId 可能重复，type 让 worker 识别任务种类）。
 */
import type { TaskType, WorkerClientOptions, WorkerResultMessage } from './type'

interface Job<T = unknown> {
  type?: TaskType
  payload?: unknown
  resolve: (_value: T) => void
  reject: (_err: unknown) => void
  timer?: ReturnType<typeof setTimeout>
}

export class WorkerClient {
  private worker: Worker | null = null // 当前 worker 实例，销毁后置 null
  private job: Job<unknown> | null = null // 当前正在执行的任务
  private queue: Job<unknown>[] = [] // 排队的任务，先进先出
  private taskId = 0
  private destroyed = false // 是否已销毁，销毁后不再创建 worker
  private readonly create: () => Worker
  private readonly options: WorkerClientOptions

  constructor(create: () => Worker, options: WorkerClientOptions = {}) {
    this.create = create
    this.options = options
  }

  // worker.onmessage 回调，处理 worker 回包
  private onMessage(event: MessageEvent<WorkerResultMessage>): void {
    const data = event.data
    if (!data || typeof data !== 'object' || !('taskId' in data)) return
    // 只消费当前在跑的任务的回包，丢弃已超时/取消的迟到消息
    if (!this.job || data.taskId !== this.taskId) return
    const job = this.job
    this.job = null
    if (job.timer) clearTimeout(job.timer)
    if (data.error) job.reject(new Error(data.error))
    else job.resolve(data.result)
    this.dispatch()
  }
  // worker.onerror 回调：worker 脚本崩溃（代码 bug、内存耗尽等），线程报废。
  // 只让"当前在跑的那个任务"失败；排队中的任务不清空，重建 worker 后继续执行。
  // （任务内部抛的业务错误走 { taskId, error } 回包，在 onMessage 里只拒绝该任务，不走这里）
  private failCurrent(err: Error): void {
    const job = this.job
    this.job = null
    if (job?.timer) clearTimeout(job.timer)
    job?.reject(err)
    // 报废的 worker 置空，下次 dispatch 时 ensureWorker 会自动重建
    this.terminate()
    this.dispatch()
  }
  // worker 线程销毁后无法复用，重新创建一个新的 worker
  private terminate(): void {
    this.worker?.terminate()
    this.worker = null
  }

  /**
   * 提交一个任务，返回结果 Promise（排队直到 worker 空闲）。
   * @param payload 任务参数
   * @param type    任务类型；省略时用 options.taskType，再省略则不下发 type 字段
   */
  run<T = unknown>(payload: unknown, type?: TaskType): Promise<T> {
    return new Promise<T>((resolve, reject) => {
      const job: Job<T> = { resolve: resolve as (_v: T) => void, reject }
      const timeout = this.options.timeout ?? 0
      if (timeout > 0) {
        job.timer = setTimeout(() => {
          // 只有该任务还在执行中才判超时；超时后 worker 迟到的回包会被 taskId 过滤掉
          if (this.job === (job as Job<unknown>)) {
            this.job = null
            this.terminate()
            reject(new Error(`worker task timed out after ${timeout}ms`))
            this.dispatch()
          }
        }, timeout)
      }
      this.queue.push({ ...job, payload, type: type ?? this.options.taskType } as Job<unknown>)
      this.dispatch()
    })
  }

  destroy(): void {
    this.destroyed = true
    const err = new Error('worker client destroyed')
    this.job?.reject(err)
    this.job = null
    this.terminate()
    while (this.queue.length) this.queue.shift()!.reject(err)
  }

  /** 懒创建 worker，避免构造即占用线程 */
  private dispatch(): void {
    // 当前有任务在跑，或队列空了，就不再调度
    if (this.job || this.queue.length === 0) return
    const worker = this.ensureWorker()
    const job = this.queue.shift()!
    this.job = job
    this.taskId++
    worker.postMessage({ taskId: this.taskId, type: job.type, payload: job.payload })
  }
  private ensureWorker(): Worker {
    if (this.destroyed) throw new Error('worker client already destroyed')
    if (!this.worker) {
      this.worker = this.create()
      this.worker.onmessage = event => this.onMessage(event as MessageEvent<WorkerResultMessage>)
      this.worker.onerror = event => this.failCurrent(new Error(event.message || 'worker error'))
      if (this.options.initMessage !== undefined) {
        this.worker.postMessage(this.options.initMessage)
      }
    }
    return this.worker
  }
}
