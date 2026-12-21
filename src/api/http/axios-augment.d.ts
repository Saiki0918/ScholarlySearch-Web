// axios 请求配置扩展
// 如果不import xx 则无法扩展axios的类型，会被认为是一个全新的类型声明文件
import type { AxiosRequestConfig } from 'axios'
declare module 'axios' {
  interface AxiosRequestConfig {
    /** 设置后跳过全局错误 ElMessage */
    skipErrorMessage?: true
  }
  interface InternalAxiosRequestConfig {
    /** 同 AxiosRequestConfig.skipErrorMessage */
    skipErrorMessage?: true
  }
}
