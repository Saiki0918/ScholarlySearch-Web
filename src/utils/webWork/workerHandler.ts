/**
 * worker 侧辅助：把任务处理函数接入统一的 { taskId, type, payload } -> { taskId, result|error } 协议，
 * 省去每个 worker 手写消息解析、try/catch、回包样板代码。
 *
 * 两种用法：
 *
 * 1) 单任务 worker（只处理一种任务，忽略 type）：
 *   createHandler(async (payload: { start: number; end: number }) => {
 *     return md5(await file!.slice(payload.start, payload.end).arrayBuffer())
 *   }, msg => {
 *     // 可选：处理 init 之类的非任务消息，返回 true 表示已消费、不按任务处理
 *     if (msg.type === 'init') { file = msg.payload; return true }
 *     return false
 *   })
 *
 * 2) 多任务 worker（按 type 分发；taskId 会复用，type 才是任务身份）：
 *   export const enum TaskType { Hash = 'hash', Compress = 'compress' }
 *   createHandler({
 *     [TaskType.Hash]: async payload => md5(await read(payload)),
 *     [TaskType.Compress]: async payload => compress(payload),
 *   })
 *   // 回包自动带回 taskId + type，主线程可按类型校验/排查
 */
import type { TaskType, WorkerTaskMessage, WorkerResultMessage } from './type'

type TaskHandler<TPayload = unknown, TResult = unknown> = (
  _payload: TPayload,
) => TResult | Promise<TResult>

/** 按任务类型分发的 handler 表 */
export type TaskHandlerMap = Record<TaskType, TaskHandler>

function reply(taskId: number, type: TaskType | undefined, extra: object): void {
  // exactOptionalPropertyTypes 下可选属性不能显式赋 undefined，有值才带上 type
  const message: WorkerResultMessage =
    type === undefined ? { taskId, ...extra } : { taskId, type, ...extra }
  ;(self as unknown as Worker).postMessage(message)
}

export function createHandler<TPayload = unknown, TResult = unknown>(
  handlers: TaskHandlerMap | TaskHandler<TPayload, TResult>, // 单任务或多任务 handler
  onOther?: (_message: Record<string, unknown>) => boolean, // 可选：处理非任务消息，返回 true 表示已消费、不按任务处理
): void {
  self.onmessage = async (event: MessageEvent<WorkerTaskMessage & Record<string, unknown>>) => {
    const data = event.data
    if (!data || typeof data !== 'object') return

    if (onOther?.(data)) return

    const taskId = data.taskId as number | undefined
    if (taskId === undefined) return // 非本协议消息，忽略

    const type = data.type as TaskType | undefined
    const handler =
      typeof handlers === 'function' ? handlers : type !== undefined ? handlers[type] : undefined

    if (!handler) {
      reply(taskId, type, { error: `no handler for task type: ${String(type)}` })
      return
    }

    try {
      const result = await handler(data.payload as TPayload)
      reply(taskId, type, { result })
    } catch (err) {
      reply(taskId, type, { error: `${err}` })
    }
  }
}
