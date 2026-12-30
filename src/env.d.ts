/// <reference types="unplugin-icons/types/vue" />

declare module '*.vue' {
  import type { DefineComponent } from 'vue'
  const component: DefineComponent<{}, {}, any>
  export default component
}

// import.mate.env环境变量定义类型
interface ImportMetaEnv {
  readonly VITE_ENV?: string
}
