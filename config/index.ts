import pro from './pro.proxy.ts'
import dev from './dev.proxy.ts'

import type { baseURL } from './proxy.type.ts'

class ServerConfig {
  static EnvKey = ['development', 'production']
  static httpUrl: Record<string, baseURL> = {
    development: dev.baseUrl,
    production: pro.baseUrl,
  }
  static proxy = {
    development: dev.proxy,
    production: pro.proxy,
  }
}

class InitServeConfig {
  _env: string = 'development'

  getProxy(env: string) {
    // console.log('env', env)
    this._env = env
    const isEnvKey = (key: string): key is keyof typeof ServerConfig.proxy => {
      return ServerConfig.EnvKey.includes(key)
    }
    if (env && isEnvKey(env)) {
      return ServerConfig.proxy[env]
    }
    return ServerConfig.proxy.development
  }

  getEnv() {
    this._env = process.env.NODE_ENV || import.meta.env.MODE || 'development'
    return this._env
  }

  getHttpUrl() {
    const result = {} as Record<string, baseURL>

    for (const key of Object.keys(ServerConfig.httpUrl) as Array<
      keyof typeof ServerConfig.httpUrl
    >) {
      const http = ServerConfig.httpUrl[key]
      if (!http) continue
      result[key] = {} as baseURL

      for (const subKey of Object.keys(http) as Array<keyof baseURL>) {
        result[key][subKey] = (import.meta.env.VITE_BASE_URL ?? '') + http[subKey]
      }
    }

    return result
  }
}

export default new InitServeConfig()
