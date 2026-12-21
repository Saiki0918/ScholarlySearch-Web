import type { baseURL, proxy } from './proxy.type.ts'

// Http request
const devBaseURL: baseURL = {
  TOTAL_URL: '/proxy',
  ICONIFY_URL: '/iconify',
}
// Vite proxy
const devProxy: proxy = {
  '/proxy': {
    // Paper-Fetcher-Manage 的本地 Flask 端口对应后端 .env 的 FLASK_RUN_PORT。
    target: 'http://127.0.0.1:5001',
    changeOrigin: false,
    rewrite: (path: string) => path.replace(/\/proxy/, ''),
  },
  '/iconify': {
    target: 'https://api.iconify.design',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/\/iconify/, ''),
  },
}

export default {
  proxy: devProxy,
  baseUrl: devBaseURL,
}
