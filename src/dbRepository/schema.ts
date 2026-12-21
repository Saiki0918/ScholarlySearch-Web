/**
 * 数据库名称、版本、objectStore、index 的统一声明文件
 * 各版本的结构定义放在 schema/ 目录下。
 */
// 数据库名称
export const DEFAULT_INDEXED_DB_NAME = `${import.meta.env.VITE_STORAGE_PRE ?? ''}navigation`

// @FUTURE 后续版本升级替换位置
import { IndexedDBSchemaV100 } from './schema/v1.0.0'
/**
 * 数据库版本号
 * 调整对象仓库（object store）或索引时，需要提升数据库版本号。
 * --- IGNORE ---
 * 1.0.0: 初始版本，包含 password_records、background_img 表
 */
export const DEFAULT_INDEXED_DB_VERSION = IndexedDBSchemaV100.version
export const INDEXED_DB_STORE = IndexedDBSchemaV100.stores
/**
 * 项目默认的 IndexedDB 结构
 * 这里只创建表和索引，不做删除操作，避免升级时误删用户数据。
 */
export function createDefaultIndexedDBSchema(dbName = DEFAULT_INDEXED_DB_NAME) {
  return IndexedDBSchemaV100.createDefaultIndexedDBSchema(dbName)
}
