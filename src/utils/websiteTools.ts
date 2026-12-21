import { _window } from '@/global'
import axios from 'axios'
// @ts-ignore
import psl from 'psl'

export class WebsiteTools {
  // 是否是合法的DNS
  static validDNS(hostname: string) {
    if (hostname.length === 0 || hostname.length > 253 || !psl.isValid(hostname)) return false

    const labels = hostname.split('.')
    let flag = true
    const labelRegex = /^[a-z0-9]([a-z0-9\\-]{0,61}[a-z0-9])?$/
    for (let i = 0; i < labels.length; ++i) {
      const label = labels[i]!
      if (label.length === 0 || label.length > 63 || !labelRegex.test(label)) {
        flag = false
        break
      }
    }
    return flag
  }

  // 是否是纯 ip 地址
  static isIPAddress(ip: string) {
    return /^(?:\d{1,3}\.){3}\d{1,3}$/.test(ip) || /^([0-9a-fA-F:]+:+)+[0-9a-fA-F]+$/.test(ip) // 简化 IPv6
  }

  // DNS 解析
  static async analysisDNS(url: string) {
    try {
      const hostname = new URL(url).hostname
      if (!WebsiteTools.validDNS(hostname)) return false
      const requests = [
        axios({
          method: 'get',
          baseURL: 'https://cloudflare-dns.com/dns-query',
          headers: {
            accept: 'application/dns-json',
          },
          params: {
            name: hostname,
            type: 'A',
          },
        }),
        axios({
          method: 'get',
          baseURL: 'https://cloudflare-dns.com/dns-query',
          headers: {
            accept: 'application/dns-json',
          },
          params: {
            name: hostname,
            type: 'AAAA',
          },
        }),
      ]
      const res: any = await new Promise((resolve, rejects) => {
        let settledCount = 0
        requests.forEach(request => {
          request
            .then(res => resolve(res))
            .catch(() => {
              ++settledCount
              if (settledCount === requests.length) {
                rejects(false)
              }
            })
        })
      })
      return res ? res.Status === 0 : false
    } catch (err) {
      _window._log.error(`${err}`)
      return false
    }
  }

  // 通过加载静态资源判断连通性 ——> 超过一定时间未响应才认为是无法连接
  static async checkByImg(url: string, timeout: number = 5000) {
    return new Promise(resolve => {
      const img = new Image()
      img.src = url
      let time = setTimeout(() => {
        _window._log.error(`连接: ${url} 超时，连接失败`)
        img.src = ''
        resolve(false)
      }, timeout)
      img.onload = () => {
        resolve(true)
        clearTimeout(time)
      }
      img.onerror = () => {
        resolve(true)
        clearTimeout(time)
      }
    })
  }

  // fetch 请求 ——> 超过一定时间未响应才认为是无法连接
  static async checkFetch(url: string, timeout: number = 2000) {
    return new Promise(resolve => {
      const controller = new AbortController()
      let time = setTimeout(() => {
        _window._log.error(`连接: ${url} 超时，连接失败`)
        controller.abort()
        resolve(false)
      }, timeout)
      fetch(url, {
        mode: 'no-cors',
        method: 'head',
        signal: controller.signal,
      }).then(
        () => {
          resolve(true)
          clearTimeout(time)
        },
        () => {
          resolve(true)
          clearTimeout(time)
        },
      )
    })
  }
}

export const internalHostname = new Set()

// 获取域名的主机名
export function getHostname(origin: string) {
  try {
    return new URL(origin).hostname || origin
  } catch {
    return origin.replace(/^https?:\/\//, '').replace(/\/$/, '') || origin
  }
}
// 获取域名的主域名
export function getOrigin(origin: string) {
  try {
    return new URL(origin).origin
  } catch {
    return origin
  }
}
