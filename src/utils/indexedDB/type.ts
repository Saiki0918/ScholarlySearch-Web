export interface IndexedDBIndexSchema {
  name: string
  keyPath: string | string[]
  options?: IDBIndexParameters
}
export interface IndexedDBObjectStoreSchema {
  name: string
  options?: IDBObjectStoreParameters
  indexes?: IndexedDBIndexSchema[]
}

export interface IndexedDBUpgradeContext {
  db: IDBDatabase
  transaction: IDBTransaction
  oldVersion: number
  newVersion: number
}

export interface IndexedDBSchema {
  name: string
  version: number
  stores: IndexedDBObjectStoreSchema[]
  /**
   * 用来处理无法通过声明式 schema 表达的迁移动作。
   * 比如：读取旧 store 数据、补字段、删除废弃索引等。
   */
  upgrade?: (_context: IndexedDBUpgradeContext) => void
}
