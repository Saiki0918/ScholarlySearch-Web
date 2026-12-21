import type { IndexedDBObjectStoreSchema, IndexedDBSchema, IndexedDBUpgradeContext } from './type'
// indexedDB 工具函数
export class IndexedDBUtils {
  private db: IDBDatabase | null = null
  private opening: Promise<IDBDatabase> | null = null

  private readonly schema: IndexedDBSchema
  private readonly indexedDB: IDBFactory
  constructor(schema: IndexedDBSchema) {
    this.schema = schema
    this.indexedDB = globalThis.indexedDB
    if (!this.indexedDB) {
      throw new Error('indexedDB is unavailable in current context')
    }
  }

  // 打开数据库，如果数据库不存在则创建
  async open() {
    if (this.db) return this.db
    // 重复调用会复用同一个连接；并发打开时会复用同一个 Promise
    if (this.opening) return this.opening

    this.opening = new Promise<IDBDatabase>((resolve, reject) => {
      const request = this.indexedDB.open(this.schema.name, this.schema.version)

      // 数据库打开失败时触发
      request.onerror = () => {
        this.opening = null
        reject(request.error ?? new Error(`Failed to open indexedDB: ${this.schema.name}`))
      }

      // 数据库被其他连接占用时触发
      request.onblocked = () => {
        this.close()
      }

      // 数据库升级时触发，创建 objectStore 和 index
      request.onupgradeneeded = event => {
        const db = request.result
        const transaction = request.transaction // 数据库升级事务用于升级已有的数据表
        if (!transaction) return

        const oldVersion = event.oldVersion
        const newVersion = event.newVersion ?? this.schema.version
        this.upgrade({
          db,
          transaction,
          oldVersion,
          newVersion,
        })
      }

      // 数据库打开成功时触发
      request.onsuccess = () => {
        const db = request.result

        // 数据库版本变更时触发，关闭当前连接，避免操作过期的数据库
        db.onversionchange = () => {
          db.close()
          if (this.db === db) this.db = null
        }

        this.db = db
        this.opening = null
        resolve(db)
      }
    })

    return this.opening
  }
  // 关闭数据库连接
  close() {
    this.db?.close()
    this.db = null
    this.opening = null
  }
  // 删除数据库
  async deleteDatabase() {
    this.close()
    await new Promise<void>((resolve, reject) => {
      const request = this.indexedDB.deleteDatabase(this.schema.name)
      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve()
    })
  }

  // 升级数据库结构，确保 objectStore 和 index 存在
  protected upgrade(context: IndexedDBUpgradeContext) {
    // 动态创建 objectStore 和 index，避免升级时误删用户数据
    function ensureObjectStore(
      db: IDBDatabase,
      transaction: IDBTransaction,
      storeSchema: IndexedDBObjectStoreSchema,
    ) {
      const store = db.objectStoreNames.contains(storeSchema.name)
        ? transaction.objectStore(storeSchema.name)
        : db.createObjectStore(storeSchema.name, storeSchema.options)

      for (const indexSchema of storeSchema.indexes ?? []) {
        if (!store.indexNames.contains(indexSchema.name)) {
          store.createIndex(indexSchema.name, indexSchema.keyPath, indexSchema.options)
        }
      }
    }
    for (const storeSchema of this.schema.stores) {
      ensureObjectStore(context.db, context.transaction, storeSchema)
    }
    // 调用 schema 中的升级函数，处理无法通过声明式 schema 表达的迁移操作
    this.schema.upgrade?.(context)
  }

  // 等待数据库响应的统一封装（某一条具体的数据库命令成功完成）
  protected requestToPromise<T>(request: IDBRequest<T>) {
    return new Promise<T>((resolve, reject) => {
      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve(request.result)
    })
  }

  // 等待数据事务完成（整组数据库操作全部完成提交）
  protected waitForTransaction(transaction: IDBTransaction) {
    return new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = () => {
        reject(transaction.error ?? new DOMException('IndexedDB transaction aborted', 'AbortError'))
      }
    })
  }
  // 主动中断数据库事务
  protected abortTransaction(transaction: IDBTransaction) {
    try {
      transaction.abort()
    } catch {
      // 事务可能已经完成或中断，这里只需要吞掉二次 abort 的异常。
    }
  }
}
