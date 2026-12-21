// 将文件切成片描述（slice 是惰性的，不会真正拷贝数据）
export function splitFile(file: File, chunkSize: number) {
  const chunks: { index: number; blob: Blob }[] = []
  for (let start = 0, index = 0; start < file.size; start += chunkSize, index++) {
    chunks.push({ index, blob: file.slice(start, Math.min(start + chunkSize, file.size)) })
  }
  return chunks
}

/** 简单并发池：同时最多 running 个任务 */
export async function runPool(tasks: (() => Promise<void>)[], running: number): Promise<void> {
  let cursor = 0
  const workerCount = Math.min(running, tasks.length)
  const workers = Array.from({ length: workerCount }, async () => {
    while (cursor < tasks.length) {
      const task = tasks[cursor++]!
      await task()
    }
  })
  await Promise.all(workers)
}

export function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}
