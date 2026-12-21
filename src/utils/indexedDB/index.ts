import type { IndexedDBSchema } from './type'
import { IndexedDBUtils } from './tools'

export type IndexedDBQuery = IDBValidKey | IDBKeyRange
export type IndexedDBWriteKey = IDBValidKey
export type IndexedDBTransactionCallback<T> = (_transaction: IDBTransaction) => T | Promise<T>

/**
 * IndexedDB 业务客户端
 * 继承 IndexedDBUtils 的连接、打开、升级能力，在这里集中暴露常用数据操作方法
 * indexedDB 的事务是基于 objectStore 的，不能跨 store 进行事务操作
 * indexedDB 只能通过 index 和 key 取指定的记录，不能类似 mysql 的 where 条件查询
 */
export class IndexedDBClient extends IndexedDBUtils {
  constructor(schema: IndexedDBSchema) {
    super(schema)
  }

  /**
   * 在事务中执行一组 IndexedDB 操作。
   * callback 内建议只放 IndexedDB 请求，避免混入网络请求或长时间异步逻辑。
   */
  async transaction<T>(
    storeNames: string | string[],
    mode: IDBTransactionMode,
    callback: IndexedDBTransactionCallback<T>,
  ) {
    const db = await this.open()
    const transaction = db.transaction(storeNames, mode)
    const done = this.waitForTransaction(transaction)

    try {
      const result = await callback(transaction)
      await done
      return result
    } catch (error) {
      this.abortTransaction(transaction)
      await done.catch(() => undefined)
      throw error
    }
  }
  // 打开指定 objectStore 并在对应事务模式下执行回调
  private async withStore<T>(
    storeName: string,
    mode: IDBTransactionMode,
    callback: (_store: IDBObjectStore) => T | Promise<T>,
  ) {
    return this.transaction<T>(storeName, mode, transaction =>
      callback(transaction.objectStore(storeName)),
    )
  }

  // 新增一条记录，已存在相同 key 时会抛出 IndexedDB 约束错误
  async add<T = unknown>(storeName: string, value: T, key?: IndexedDBWriteKey) {
    return this.withStore<IDBValidKey>(storeName, 'readwrite', store =>
      this.requestToPromise<IDBValidKey>(
        key === undefined ? store.add(value) : store.add(value, key),
      ),
    )
  }

  /**
   * 根据主键或 key range 查询单条记录
   * @param storeName
   * @param query 可以是 key 的值，或者 IDBKeyRange.bound(2, 5)表示：2 <= key <= 5
   * @returns 单条记录
   */
  async get<T = unknown>(storeName: string, query: IndexedDBQuery) {
    return this.withStore<T | undefined>(storeName, 'readonly', store =>
      this.requestToPromise<T | undefined>(store.get(query)),
    )
  }
  // 通过指定索引查询单条记录
  async getByIndex<T = unknown>(storeName: string, indexName: string, query: IndexedDBQuery) {
    return this.withStore<T | undefined>(storeName, 'readonly', store =>
      this.requestToPromise<T | undefined>(store.index(indexName).get(query)),
    )
  }

  // 根据可选查询条件批量读取记录 返回数组
  async getAll<T = unknown>(storeName: string, query?: IndexedDBQuery | null, count?: number) {
    return this.withStore<T[]>(storeName, 'readonly', store =>
      this.requestToPromise<T[]>(store.getAll(query, count)),
    )
  }
  // 通过指定索引批量查询记录
  async getAllByIndex<T = unknown>(
    storeName: string,
    indexName: string,
    query?: IndexedDBQuery | null,
    count?: number,
  ) {
    return this.withStore<T[]>(storeName, 'readonly', store =>
      this.requestToPromise<T[]>(store.index(indexName).getAll(query, count)),
    )
  }

  // 根据主键或 key range 查询记录对应的 key
  async getKey(storeName: string, key: IndexedDBQuery) {
    return this.withStore<IDBValidKey | undefined>(storeName, 'readonly', store =>
      this.requestToPromise<IDBValidKey | undefined>(store.getKey(key)),
    )
  }

  // 新增或覆盖一条记录
  async put<T = unknown>(storeName: string, value: T, key?: IndexedDBWriteKey) {
    return this.withStore<IDBValidKey>(storeName, 'readwrite', store =>
      this.requestToPromise<IDBValidKey>(
        key === undefined ? store.put(value) : store.put(value, key),
      ),
    )
  }
  // 批量写入多条记录，空数组会直接返回空结果
  async bulkPut<T = unknown>(storeName: string, values: T[]) {
    if (values.length === 0) return []

    return this.withStore<IDBValidKey[]>(storeName, 'readwrite', async store => {
      const requests = values.map(value => store.put(value))
      return Promise.all(requests.map(request => this.requestToPromise<IDBValidKey>(request)))
    })
  }

  // 根据主键或 key range 删除记录
  async delete(storeName: string, key: IndexedDBQuery) {
    await this.withStore<void>(storeName, 'readwrite', store =>
      this.requestToPromise(store.delete(key)),
    )
  }
  // 根据索引删除记录
  async deleteByIndex(storeName: string, indexName: string, query: IndexedDBQuery) {
    await this.withStore<void>(storeName, 'readwrite', async store => {
      const primaryKey = await this.requestToPromise<IDBValidKey | undefined>(
        store.index(indexName).getKey(query),
      )

      if (primaryKey === undefined) return

      await this.requestToPromise(store.delete(primaryKey))
    })
  }
  // 批量删除多条记录，空数组会直接结束
  async deleteMany(storeName: string, keys: IndexedDBQuery[]) {
    if (keys.length === 0) return

    await this.withStore<void>(storeName, 'readwrite', async store => {
      const requests = keys.map(key => store.delete(key))
      await Promise.all(requests.map(request => this.requestToPromise(request)))
    })
  }

  // 清空指定 objectStore 的全部记录
  async clear(storeName: string) {
    await this.withStore<void>(storeName, 'readwrite', store =>
      this.requestToPromise(store.clear()),
    )
  }

  // 统计指定 objectStore 中符合条件的记录数量
  async count(storeName: string, query?: IndexedDBQuery) {
    return this.withStore<number>(storeName, 'readonly', store =>
      this.requestToPromise<number>(store.count(query)),
    )
  }

  // 判断指定 key 是否存在对应记录
  async has(storeName: string, key: IndexedDBQuery) {
    const value = await this.getKey(storeName, key)
    return value !== undefined
  }

  /**
   * 局部更新一条记录
   * patch 可以是字段补丁，也可以是基于当前记录返回新记录的函数
   */
  async update<T extends Record<string, any>>(
    storeName: string,
    key: IndexedDBWriteKey,
    patch: Partial<T> | ((_current: T) => T),
  ) {
    return this.withStore<T>(storeName, 'readwrite', async store => {
      const current = await this.requestToPromise<T | undefined>(store.get(key))
      if (!current) {
        throw new Error(`No record found in indexedDB store "${storeName}"`)
      }

      const next = typeof patch === 'function' ? patch(current) : { ...current, ...patch }
      const request = store.keyPath ? store.put(next) : store.put(next, key)
      await this.requestToPromise(request)
      return next
    })
  }
}
