import type { IndexedDBSchema } from './base'

/**
 * --- IGNORE ---
 * 1.0.0: 初始版本
 */
const INDEXED_DB_VERSION_V100 = 1
const INDEXED_DB_STORE_V100 = {
  passwordRecords: 'password_records', // 用户密码库
  backgroundImg: 'background_img', // 背景图
} as const
export const IndexedDBSchemaV100: IndexedDBSchema = {
  version: INDEXED_DB_VERSION_V100,
  stores: INDEXED_DB_STORE_V100,
  createDefaultIndexedDBSchema(dbName: string) {
    return {
      name: dbName,
      version: INDEXED_DB_VERSION_V100,
      stores: [
        {
          name: INDEXED_DB_STORE_V100.passwordRecords,
          options: { keyPath: 'id' },
          indexes: [
            { name: 'origin', keyPath: 'origin' },
            { name: 'account', keyPath: 'account' },
            { name: 'origin_account', keyPath: ['origin', 'account'] },
          ],
        },
        {
          name: INDEXED_DB_STORE_V100.backgroundImg,
          options: { keyPath: 'id' },
        },
      ],
    }
  },
} as const
