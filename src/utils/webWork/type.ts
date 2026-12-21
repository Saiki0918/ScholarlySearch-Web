// 任务类型标识：数字或字符串，由调用方定义枚举/常量（如 TaskType.Hash / 'hash'）
export type TaskType = number | string
// 主线程 -> worker 的任务消息：taskId 由封装层自动注入；type 区分不同任务，worker 回包必须原样带回 taskId 和 type
export interface WorkerTaskMessage<T = unknown> {
  taskId: number
  type: TaskType
  payload: T
}

// worker -> 主线程 的结果消息
export interface WorkerResultMessage<T = unknown> {
  taskId: number // uuid 唯一标识
  type?: TaskType // 原样带回任务类型（可选），便于日志排查与 worker 侧自校验
  result?: T // 任务结果
  error?: string // 错误信息（字符串化），worker 侧不抛异常，封装层只 reject(error)
}

export interface WorkerClientOptions {
  /**
   * 默认任务类型：run(payload) 不显式传 type 时使用。
   * worker 侧如果只处理一种任务，可以固定这个值简化协议。
   */
  taskType?: TaskType
  initMessage?: unknown // worker 初始化消息（可选）
  timeout?: number // 单个任务的超时时间（毫秒），默认 0 表示不限制
}

export interface WorkerPoolOptions extends WorkerClientOptions {
  size?: number // 池内 worker 数量，默认跟随 CPU 核心数
}
