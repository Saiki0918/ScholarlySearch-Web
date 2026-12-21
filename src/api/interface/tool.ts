import { _baseURL, request } from '../http'
const baseURL = _baseURL.TOTAL_URL

// 中翻英
export function translate(searchText: string) {
  return request({
    baseURL,
    url: '/tool/translate',
    method: 'post',
    data: {
      search_text: searchText,
    },
  })
}
