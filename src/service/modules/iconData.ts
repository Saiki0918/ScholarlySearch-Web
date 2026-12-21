import { _window } from '@/global.ts'
import BaseApi from '../utils/base.api.ts'
import { typeCheck, isChinese } from '@/utils/types.ts'
import { getIconsByName, getIconNames, searchIcon } from '@/api/interface/icon.ts'
import { translate } from '@/api/interface/tool'

export type iconPrefixType = 'lucide' | 'ph' | 'mdi' | 'line-md'
export const iconPrefix = ['lucide', 'ph', 'mdi', 'line-md']
class IconData extends BaseApi {
  nameMap = new Map<iconPrefixType, string[]>()
  allMap = new Map<iconPrefixType, string[]>()
  currentType: iconPrefixType | null = null // 当前选中的icon类型
  total: number = 0 // 当前选中类型icon的数量

  // 设置当前type下的icon-name列表和数量(用于后续查询)以及当前type
  private setCurrentIconNames(type: iconPrefixType, icons: string[]) {
    this.nameMap.set(type, icons)
    this.total = icons.length
    this.currentType = type
  }

  // 获取当前type下的icon数和name
  async getIconNames(type: iconPrefixType) {
    try {
      if (this.allMap.has(type)) {
        this.setCurrentIconNames(type, this.allMap.get(type)!)
        return true
      }
      const res: any = await getIconNames(type)
      if (res.uncategorized && typeCheck(res.uncategorized, 'array')) {
        this.setCurrentIconNames(type, res.uncategorized)
        this.allMap.set(type, res.uncategorized)
        return true
      } else if (res.categories && typeCheck(res.categories, 'object')) {
        const keys = Object.keys(res.categories)
        const icons: string[] = []
        for (let i = 0; i < keys.length; ++i) {
          const key = keys[i] as string
          const _icons = res.categories[key]
          if (typeCheck(_icons, 'array')) {
            icons.push(..._icons)
          }
        }
        this.setCurrentIconNames(type, icons)
        this.allMap.set(type, icons)
        return true
      }
      return false
    } catch (error) {
      _window._log.error(`请求失败: ${error}`) // 直接捕获错误
      return false
    }
  }

  async getIconsByPage(pageIndex: number, pageSize: number) {
    if (!this.currentType) throw new Error('请先获取对应type的icon-name')
    if (pageIndex <= 0) {
      _window._log.error(`输入的pageIndex不合法`)
      return []
    }
    const maxPage = Math.ceil(this.total / pageSize)
    if (pageIndex > maxPage) {
      _window._log.error(`请求的数量大于icon的数量${this.total / pageSize}`)
      return []
    }
    const startIndex = (pageIndex - 1) * pageSize
    const endIndex = pageIndex * pageSize
    const iconNames = this.nameMap.get(this.currentType)
    if (iconNames) {
      let names = []
      for (let i = startIndex; i < endIndex && i < this.total; ++i) {
        names.push(iconNames[i])
      }
      const res: any = await getIconsByName(this.currentType, names.join(','))
      const icons: { icon: string; name: string }[] = []
      if (res.icons) {
        const keys = Object.keys(res.icons)
        for (let j = 0; j < keys.length; ++j) {
          const key = keys[j]
          const icon = res.icons[key!]
          icons.push({
            name: `${this.currentType}:${key}`,
            icon: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${res.width} ${res.height}">${icon.body}</svg>`,
          })
        }
      }
      return icons
    }
    return []
  }

  async searchIcons(key: string) {
    try {
      if (!key || key.trim().length === 0) return false
      let searchKey: any = key.trim()
      const isChineseKey = isChinese(searchKey)
      if (isChineseKey) {
        const translatedRes = await translate(key)
        searchKey = translatedRes.data
          ?.split(';')
          .map((item: string) => item.replace(/[（(].*?[）)]/g, ''))
          .slice(0, 3)
      }
      const searchRequest = async (_key: string) => {
        try {
          const res: any = await searchIcon(this.currentType!, _key)
          if (res.icons && typeCheck(res.icons, 'array')) {
            const icons = []
            for (let i = 0; i < res.icons.length; ++i) {
              const iconsName = res.icons[i].split(':')
              if (iconsName && iconsName.length === 2) {
                icons.push(iconsName[1])
              }
            }
            return icons
          }
          return []
        } catch (error) {
          _window._log.error(`搜索请求失败: ${error}`)
          return []
        }
      }
      const resultsPromises = isChineseKey
        ? searchKey.map((text: string) => searchRequest(text))
        : [searchRequest(searchKey)]
      const results = await Promise.all(resultsPromises)
      const iconsSet = new Set<string>()
      for (const icons of results) {
        for (const icon of icons) {
          iconsSet.add(icon)
        }
      }
      this.setCurrentIconNames(this.currentType!, [...iconsSet])
      return true
    } catch (error) {
      _window._log.error(`请求失败: ${error}`)
      return false
    }
  }

  // 随机选取icon
  async getRandomIcons() {
    // 随机选取icon库中的一个
    let randomType: iconPrefixType = iconPrefix[
      Math.floor(Math.random() * iconPrefix.length)
    ] as iconPrefixType
    let icons = this.allMap.get(randomType)
    if (!icons || icons.length === 0) {
      // 如果没有记录的icon库
      const res = await this.getIconNames(randomType)
      if (!res) return null
      icons = this.nameMap.get(randomType)
    }
    // 随机选取库中的一个icon
    if (!icons || icons.length === 0) return null
    const randomIcon = icons[Math.floor(Math.random() * icons.length)]
    return randomIcon ? `${randomType}:${randomIcon}` : null
  }

  override clear() {
    this.nameMap.clear()
    this.allMap.clear()
  }
}

export const iconData = new IconData()
