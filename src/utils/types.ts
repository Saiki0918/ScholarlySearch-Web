/**
 * 参数类型检查
 * @param date 需要检查的数据
 * @param type 正确的类型
 */
import { loadIcon } from '@iconify/vue'
import { WebsiteTools } from './websiteTools'
import { variableType } from './mergeOptions'
export function typeCheck(data: any, type: string) {
  let isValid = true
  switch (type) {
    case 'array':
      isValid = Array.isArray(data)
      break
    case 'undefined':
      isValid = data === undefined
      break
    case 'url':
      try {
        const match = data.match(/https?:\/\//g)
        if (!/^https?:\/\//.test(data) || !(match && match.length === 1)) return false
        const hostname = new URL(data).hostname
        if (!WebsiteTools.isIPAddress(hostname)) {
          isValid = WebsiteTools.validDNS(hostname)
        } else {
          isValid = true
        }
      } catch {
        isValid = false
      }
      break
    default:
      isValid = typeof data === type
  }
  return isValid
}

// 判断字符是否是数字字符
export function isStringNumber(value: any): boolean {
  if (!typeCheck(value, 'string')) return false
  return !Number.isNaN(Number(value))
}

// 判断是否是中文
export function isChinese(value: any): boolean {
  if (/^\p{Script=Han}|\s+$/u.test(value)) return true
  return false
}

export async function typeIcon(data: any): Promise<boolean> {
  if (!data.includes(':')) return false
  try {
    await loadIcon(data)
    return true
  } catch {
    return false
  }
}

// 判断字符是否是空字符串
export function isEmpty(value: string) {
  return value.trim().length === 0
}

// 判断表单是否发生变化
// value: 当前表单数据，old: 一开始的表单数据(不传则表示判断为空), customCompare: 可选的自定义比较函数，返回true表示数据发生变化
export function isFormChanged(
  value: any,
  old?: any,
  customCompare?: (_value: any) => boolean,
): boolean {
  if (customCompare) return customCompare(value)
  // 数组遍历
  function arrayCompare(arr1: any[], arr2: any[]) {
    if (arr1.length !== arr2.length) return true
    for (let i = 0; i < arr1.length; ++i) {
      if (isFormChanged(arr1[i], arr2[i])) return true
    }
    return false
  }
  let flag = true
  if (!value && !old) return false
  const type = variableType(value)
  switch (type) {
    case 'string':
      flag = old ? value !== old : value.trim().length > 0
      break
    case 'array':
      flag = old ? arrayCompare(value, old) : (value as any[]).length !== 0
      break
    case 'object': {
      flag = !value
      const keys = Object.keys(value as Record<string, any>)
      for (let i = 0; i < keys.length; ++i) {
        const key = keys[i] as string
        const _value = (value as Record<string, any>)[key]
        flag = isFormChanged(_value, old ? (old as Record<string, any>)[key] : undefined)
        if (flag) break
      }
      break
    }
    case 'number':
      flag = value !== old
      break
    case 'boolean':
      flag = value !== old
      break
    default:
      flag = true
      break
  }
  return flag
}
