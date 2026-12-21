/**
 * Web Worker 通用封装
 *
 * 组成：
 *  - WorkerClient  单 worker + 任务队列（一次一个任务，支持超时、出错自动重建）
 *  - WorkerPool    N 个 worker 并行池（最短队列分发，适合分片哈希等批量同构任务）
 *  - createHandler worker 侧样板：统一 { taskId, type, payload } -> { taskId, type, result|error } 协议
 *
 * 消息协议（主线程 <-> worker）：
 *  - 主线程 -> worker: { taskId, type, payload }   type 区分同一 worker 内的不同任务
 *  - worker -> 主线程: { taskId, type, result } 或 { taskId, type, error }
 *  - initMessage 在 worker 创建后立即发送一次，用于预传 File 等大对象
 **/
export { WorkerClient } from './workerClient'
export { WorkerPool, defaultPoolSize } from './workerPool'
export { createHandler, type TaskHandlerMap } from './workerHandler'
export type {
  TaskType,
  WorkerTaskMessage,
  WorkerResultMessage,
  WorkerClientOptions,
  WorkerPoolOptions,
} from './type'
