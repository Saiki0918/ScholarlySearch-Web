import type { AxiosRequestConfig } from 'axios'
import { _baseURL, request } from './index'

export type ManageRequestOptions = Pick<AxiosRequestConfig, 'signal' | 'skipErrorMessage'>

export interface PageParams {
  page?: number
  pageSize?: number
}

export interface PageResult<T> {
  page: number
  pageSize: number
  total: number
  items: T[]
}

interface ManageResponse<T> {
  code: number
  msg: string
  data: T
}

// 响应拦截器已处理业务状态码，这里取出供页面使用的 data。
export async function requestManage<T>(config: AxiosRequestConfig<unknown>): Promise<T> {
  const response = await request<ManageResponse<T>, ManageResponse<T>, unknown>({
    ...config,
    baseURL: _baseURL.TOTAL_URL,
  })
  return response.data
}
