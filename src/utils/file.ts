import crypto from 'crypto'
import { log } from './log'
import { BlobUrl } from './tools'

// 判断当前环境是 ESM 还是 CJS
export function isESM() {
  try {
    return typeof import.meta.url === 'string'
  } catch {
    return false
  }
}

export const rootPath = (async function () {
  if (typeof window !== 'undefined') {
    // 浏览器端，返回空或默认值
    return ''
  }
  if (isESM()) {
    const { fileURLToPath } = await import('node:url')
    const path = await import('node:path')
    return path.dirname(fileURLToPath(import.meta.url))
  } else {
    return __dirname
  }
})()

export function getHash(name: string, len: number = 8) {
  return crypto.createHash('md5').update(name).digest('hex').slice(0, len) // 取前8位 hash
}

// 解析 '12345'、'12.5KB'、'1.2MB' 等容量字符串为字节数，解析失败返回 NaN
export function parseBytes(size: string): number {
  const match = /^([\d.]+)\s*([KMGT]?B?)$/i.exec(String(size).trim())
  if (!match) return NaN
  const num = parseFloat(match[1]!)
  if (isNaN(num)) return NaN
  const unit = (match[2] || '').toUpperCase()
  if (unit.startsWith('G')) return num * 1024 * 1024 * 1024
  if (unit.startsWith('M')) return num * 1024 * 1024
  if (unit.startsWith('K')) return num * 1024
  return num
}

// 计算文件大小 KB/MB/GB/B
export function formatFileSize(size: number) {
  if (size >= 1024 * 1024 * 1024) return `${(size / 1024 / 1024 / 1024).toFixed(2)}GB`
  if (size >= 1024 * 1024) return `${(size / 1024 / 1024).toFixed(2)}MB`
  if (size >= 1024) return `${(size / 1024).toFixed(2)}KB`
  return `${Math.round(size)}B`
}

// 变量文本导出为文件
export class TxtExported {
  // 导出为.txt文件
  static exportAsTxt(filename: string, content: string) {
    // 创建一个 Blob 对象，指定 MIME 类型为 text/plain
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })

    // 创建临时下载链接
    const link = document.createElement('a')
    link.href = BlobUrl.createBlobUrl(blob)
    link.download = `${filename}.txt` // 指定下载文件名
    link.click()
    BlobUrl.revokeBlobUrl(link.href)
  }
  // 生成上传文本的预览链接
  static previewFileUrl(file: File) {
    return BlobUrl.createBlobUrl(file)
  }
}

// 获取文件扩展名
export function getFileExtension(fileName: string) {
  const extension = fileName.includes('.') ? fileName.split('.').pop() : 'FILE'
  return (extension || 'FILE').slice(0, 4).toUpperCase()
}

// 解压压缩包文件
/**
 * return [
 * {
 *  filename: '文件名',
 *  fileData: FileData[] // 文件数据 转 Blob 存储
 * }
 * ]
 */
export async function unzipFile(
  file: File | Blob,
): Promise<Array<{ filename: string; fileData: Blob }>> {
  // 检查是否为压缩文件
  const validTypes = [
    'application/zip',
    'application/x-zip-compressed',
    'application/x-rar-compressed',
    'application/x-rar',
    'application/gzip',
    'application/x-gzip',
    'application/x-tar',
    'application/x-7z-compressed',
  ]

  // 检查文件类型
  if (!validTypes.includes(file.type)) {
    // 如果 MIME 类型不匹配，检查文件扩展名
    const ext = file instanceof File ? getFileExtension(file.name) : ''
    const validExts = ['ZIP', 'RAR', 'GZ', 'TAR', '7Z']
    if (!validExts.includes(ext)) {
      throw new Error('不支持的文件格式，请上传 ZIP、RAR、GZ、TAR 或 7Z 格式的压缩文件')
    }
  }

  // 检查是否在浏览器环境
  if (typeof window === 'undefined') {
    throw new Error('unzipFile 只能在浏览器环境中使用')
  }

  try {
    // 动态导入 JSZip
    const JSZip = (await import('jszip')).default
    const zip = new JSZip()

    // 读取文件为 ArrayBuffer
    const arrayBuffer = await file.arrayBuffer()
    const zipContent = await zip.loadAsync(arrayBuffer)

    const result: Array<{ filename: string; fileData: Blob }> = []

    // 遍历 zip 中的所有文件
    for (const [filename, zipEntry] of Object.entries(zipContent.files)) {
      // 跳过目录
      if (zipEntry.dir) continue

      try {
        // 获取文件数据为 Blob
        const fileData = await zipEntry.async('blob')

        // 获取文件名（不包含路径）
        const baseName = filename.split('/').pop() || filename

        result.push({
          filename: baseName,
          fileData: fileData,
        })
      } catch (err) {
        // 继续处理其他文件
        log.warn(`无法解压文件: ${filename}。错误原因：${err}`)
      }
    }

    return result
  } catch (error) {
    throw new Error(`解压失败: ${error instanceof Error ? error.message : '未知错误'}`)
  }
}

// 从 Content-Disposition 响应头中提取文件名，eg: attachment; filename="wallpapers.zip"
export function getFileNameFromDisposition(disposition?: string) {
  if (!disposition) return undefined

  const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i)
  if (utf8Match) {
    return decodeURIComponent(utf8Match[1] ?? '')
  }
  const match = disposition.match(/filename="?([^"]+)"?/i)
  return match?.[1]
}
