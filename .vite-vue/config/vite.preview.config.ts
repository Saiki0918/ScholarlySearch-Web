import type { PreviewOptions } from 'vite'

/** @type {import('vite').UserConfig} */
export default {
  // Preview Options:https://vite.dev/config/preview-options.html
  open: false,
  host: '0.0.0.0',
  port: 8000,
  allowedHosts: [],
  strictPort: false,
  proxy: {},
  cors: true,
  headers: {},
} satisfies PreviewOptions
