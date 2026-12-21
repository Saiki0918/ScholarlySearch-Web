import { createServer } from 'vite'

import baseConfig from './config/vite.base.config.ts'
import myConfig from '../vite.my.config.ts'

import { mergeObject } from '../src/utils//mergeOptions.ts'

// const rootPath = __dirname
const config = mergeObject(baseConfig, myConfig)
async function startServer() {
  const server = await createServer({
    configFile: false,
    ...config,
    define: {
      'import.meta.env.VITE_BASE_URL': null,
    },
  })

  await server.listen()
  server.printUrls()
}

startServer()
