import { IndexedDBClient } from '@/utils/indexedDB'
import { BaseModel } from './base/baseModel'
import { createDefaultIndexedDBSchema, INDEXED_DB_STORE } from '../schema'

export class BackgroundImgRepository extends BaseModel {
  constructor() {
    const client = new IndexedDBClient(createDefaultIndexedDBSchema())
    const storeName = INDEXED_DB_STORE.backgroundImg!
    super(client, storeName)
  }
}
