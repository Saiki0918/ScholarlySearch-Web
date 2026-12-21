import type { IndexedDBClient } from '@/utils/indexedDB/index'

export type IndexedDBRecord<T = Record<string, any>> = T & {
  createTime: number
  updateTime: number
}

export abstract class BaseModel {
  protected PREFIX = import.meta.env.VITE_STORAGE_PRE ?? ''
  protected readonly client: IndexedDBClient
  protected readonly prefix: string
  protected readonly storeName: string

  constructor(client: IndexedDBClient, storeName: string, prefix = this.PREFIX) {
    this.client = client
    this.prefix = prefix
    this.storeName = storeName
  }

  // 创建记录
  protected createRecord<T extends Record<string, any>>(value: T): IndexedDBRecord<T> {
    const now = Date.now()
    return {
      ...value,
      createTime: now,
      updateTime: now,
    }
  }

  // 清空所有登录记录
  async clear() {
    await this.client.clear(this.storeName)
  }
}
