import type { baseURL, proxy } from './proxy.type.ts'

// Http request
const proBaseUrl: baseURL = {
  TOTAL_URL: '/proxy',
  ICONIFY_URL: '/iconify',
}
// Vite proxy
const proProxy: proxy = {
  '/proxy': {
    target: '',
    changeOrigin: false, // remember to configure the ngnix proxy, when this is false
    rewrite: (path: string) => path.replace(/\/proxy/, ''),
  },
  '/iconify': {
    target: '',
    changeOrigin: true,
    rewrite: (path: string) => path.replace(/\/iconify/, ''),
  },
}

export default {
  proxy: proProxy,
  baseUrl: proBaseUrl,
}
