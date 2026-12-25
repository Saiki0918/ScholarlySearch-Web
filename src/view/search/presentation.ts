import type { PaperKind } from '@/api/interface/paper'

export const fieldNames: Record<string, string> = {
  AI: '人工智能',
  CG: '计算机图形学',
  CT: '计算理论',
  DB: '数据库与信息检索',
  DS: '体系结构、并行与存储',
  HI: '人机交互',
  MX: '交叉与新兴领域',
  NW: '计算机网络',
  SC: '网络与系统安全',
  SE: '软件工程、操作系统与程序设计',
}

export const journalAccessLabels = {
  diamond: '钻石开放',
  open: '完全开放',
  hybrid: '混合开放',
  not_fully_open: '非全开放',
}

export const submissionLabels = { upcoming: '未截止', closed: '已截止', pending: '待公布' }
export const deadlineLabels = {
  abstract: '摘要截止',
  paper: '全文截止',
  rebuttal: '作者回复',
  decision: '录用通知',
}
export const paperKindLabels: Record<PaperKind, string> = {
  journal: '期刊论文',
  conference: '会议论文',
  preprint: '预印本',
  other: '其他文献',
}

const beijingClock = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Shanghai',
  dateStyle: 'short',
  timeStyle: 'short',
  hourCycle: 'h23',
})

export function beijingTime(iso: string) {
  const time = Date.parse(iso)
  return Number.isFinite(time) ? beijingClock.format(time) : '待公布'
}

// 期刊、会议及论文链接均来自外部索引，只在界面展示网页地址。
export function webUrl(value: string | null | undefined) {
  try {
    const url = new URL(value ?? '')
    if (url.protocol === 'https:' || url.protocol === 'http:') return url.href
  } catch {
    // 缺失或不完整的地址无需渲染为链接。
  }
  return ''
}

export function requestError(error: unknown, fallback: string) {
  const request = error as {
    response?: { data?: { msg?: string; data?: string } }
    msg?: string
    code?: string
  }
  const body = request?.response?.data
  if (body?.msg === '请求参数错误！' && typeof body.data === 'string' && body.data) {
    return body.data
  }
  if (request?.code === 'ECONNABORTED') return '查询超时，请重试。'
  return body?.msg || request?.msg || fallback
}
