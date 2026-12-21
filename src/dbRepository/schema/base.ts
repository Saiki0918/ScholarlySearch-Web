import type { IndexedDBObjectStoreSchema, IndexedDBUpgradeContext } from '@/utils/indexedDB/type'

export interface IndexedDBSchema {
  version: number
  stores: Record<string, string>
  createDefaultIndexedDBSchema: (_dbName: string) => {
    name: string
    version: number
    stores: IndexedDBObjectStoreSchema[]
    /**
     * 用来处理无法通过声明式 schema 表达的迁移动作。
     * 比如：读取旧 store 数据、补字段、删除废弃索引等。
     */
    upgrade?: (_context: IndexedDBUpgradeContext) => void
  }
}
