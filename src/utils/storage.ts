export interface MlStorageInterface {
  setItem(_key: string, _value: any): void
  setItems(_data: { key: string; value: any }[]): void
  getItem(_key: string): string | null
  removeItem(_key: string): void
  removeItems(_keys: string[]): void
  clear(): void
  has(_key: string): boolean
}

export class MlStorage implements MlStorageInterface {
  static PREFIX = import.meta.env.VITE_STORAGE_PRE
  storage: Storage

  constructor(storage: Storage) {
    this.storage = storage
  }
  static getStorageKey(key: string) {
    return `${MlStorage.PREFIX}${key}`
  }

  setItem(key: string, value: any) {
    this.storage.setItem(MlStorage.getStorageKey(key), value)
  }
  setItems(data: { key: string; value: any }[]): void {
    data.forEach(item => this.setItem(item.key, item.value))
  }

  getItem(key: string) {
    return this.storage.getItem(MlStorage.getStorageKey(key))
  }
  getItems(keys: string[]) {
    return Object.fromEntries(
      keys.map(key => [key, this.storage.getItem(MlStorage.getStorageKey(key)) ?? null]),
    )
  }

  removeItem(key: string) {
    this.storage.removeItem(MlStorage.getStorageKey(key))
  }
  removeItems(keys: string[]) {
    keys.forEach(key => this.removeItem(key))
  }

  clear(prefix = MlStorage.PREFIX) {
    const keys: string[] = []
    for (let i = 0; i < this.storage.length; i++) {
      const key = this.storage.key(i)
      if (key?.startsWith(prefix)) {
        keys.push(key)
      }
    }
    keys.forEach(key => this.storage.removeItem(key))
  }

  has(key: string) {
    return this.storage.getItem(MlStorage.getStorageKey(key)) !== null
  }
}
