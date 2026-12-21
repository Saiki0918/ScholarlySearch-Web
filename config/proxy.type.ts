import type { ProxyOptions } from 'vite'

export interface baseURL {
  TOTAL_URL: string
  ICONIFY_URL: string
}

export interface proxy {
  [key: string]: string | ProxyOptions
}
