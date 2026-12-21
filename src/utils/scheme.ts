import Color from 'colorjs.io'

// Light: 浅色 Dark: 深色 System: 自动(跟随系统)
export type SchemeMode = 'System' | 'Light' | 'Dark'
const IOS_DARK_TOKENS = {
  darkBackground: '#1C1C1E',
  lightBackground: '#fff',
  secondary: '#2C2C2E',
  tertiary: '#3A3A3C',
  quaternary: '#48484A',
  gray: {
    5: '#636366',
    6: '#8E8E93',
  },
  iosBlue: '#0A84FF',
}

export const SCHEMEATTRIBUTE = 'data-scheme-value'

// 深色模式适配封装
class SkinColorSwitch {
  // 创建监听事件 如何样式跟随系统
  mediaQuery: MediaQueryList | null = null
  currentScheme: 'Light' | 'Dark' = 'Light'
  addMediaListener() {
    this.mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    this.mediaQuery.addEventListener('change', this.handleColorSchemeChange.bind(this))
  }
  removeMediaListener() {
    if (this.mediaQuery == null) return
    this.mediaQuery.removeEventListener('change', this.handleColorSchemeChange)
    this.mediaQuery = null
  }

  handleColorSchemeChange() {
    if (this.mediaQuery?.matches) {
      document.documentElement.classList.remove('light')
      document.documentElement.classList.add('dark')
      this.currentScheme = 'Dark'
    } else {
      document.documentElement.classList.remove('dark')
      document.documentElement.classList.add('light')
      this.currentScheme = 'Light'
    }
    document.documentElement.setAttribute(SCHEMEATTRIBUTE, this.currentScheme.toLocaleLowerCase())
  }

  // 设置html上的模式
  changeSchemeHtml(schemeMode: SchemeMode) {
    // document.documentElement.classList.add(schemeMode.toLowerCase())
    if (schemeMode === 'System') {
      // 跟随系统
      if (this.mediaQuery === null) {
        this.addMediaListener()
        this.handleColorSchemeChange()
      }
      return
    }
    if (this.mediaQuery) this.removeMediaListener()
    // console.log('schemeMode', schemeMode)
    document.documentElement.className = schemeMode.toLocaleLowerCase()
    document.documentElement.setAttribute(SCHEMEATTRIBUTE, schemeMode.toLocaleLowerCase())
    this.currentScheme = schemeMode
  }

  // 计算对比度
  constrast(color: string, schemeMode: 'Light' | 'Dark') {
    if (schemeMode === 'Light') {
      const light = new Color(IOS_DARK_TOKENS.lightBackground)
      return light.contrast(new Color(color), 'WCAG21').toFixed(3)
    } else if (schemeMode === 'Dark') {
      const dark = new Color(IOS_DARK_TOKENS.darkBackground)
      return dark.contrast(new Color(color), 'WCAG21').toFixed(3)
    }
    return 1
  }

  // 返回对应模式的颜色
  color(color: string) {
    return this.currentScheme === 'Light' ? color : this.generateDarkColor(color)
  }

  // 风格色彩映射（浅色 → 深色）
  generateDarkColor(_color: string) {
    const color = new Color(_color).to('srgb')

    // 将透明黑转换成透明白
    const convertBlackAlphaToWhite = (c: Color) => {
      if (c.r === 0 && c.g === 0 && c.b === 0) {
        return new Color({
          space: 'srgb',
          coords: [255, 255, 255],
          alpha: c.alpha * 1.4,
        })
      }
      return null
    }
    // 检测颜色是否灰度色
    const isGray = (color: string) => {
      const c = new Color(color).to('oklab')
      return Math.abs(c.a) < 0.01 && Math.abs(c.b) < 0.01
    }
    // 灰度 → iOS 深色映射
    const mapGrayToDark = (color: string) => {
      const l = new Color(color).to('oklab').l

      if (l >= 0.95) return IOS_DARK_TOKENS.darkBackground // #fff → #1C1C1E
      if (l >= 0.9) return IOS_DARK_TOKENS.secondary
      if (l >= 0.8) return IOS_DARK_TOKENS.tertiary
      if (l >= 0.7) return IOS_DARK_TOKENS.quaternary
      if (l >= 0.6) return IOS_DARK_TOKENS.gray[5]
      return IOS_DARK_TOKENS.gray[6]
    }
    // 彩色增强曲线
    const enhanceColor = (color: string) => {
      const c = new Color(color).to('oklch')
      const enhanced = new Color('oklch', [
        Math.min(1, c.l + 0.05),
        Math.min(0.35, c.c * 1.15),
        c.h,
      ])
      return enhanced.to('srgb').toString({ format: 'hex' })
    }

    const overlay = convertBlackAlphaToWhite(color)
    if (overlay) return overlay.toString({ format: 'srgb' })

    // 2. 灰色 → iOS 灰色 Token
    if (isGray(_color)) {
      return mapGrayToDark(_color)
    }

    // 3. iOS 蓝色特判
    if (color.to('srgb').toString({ format: 'hex' }).toLowerCase() === '#007aff') {
      return IOS_DARK_TOKENS.iosBlue
    }

    // 4. 自定义彩色 → 增强提升（更亮、更干净）
    return enhanceColor(_color)
  }

  // 风格色彩映射
  generateLightColor(_color: string) {
    const color = new Color(_color).to('oklch')

    // 色相
    const Hue = color.h

    // 轻微降低 chroma（饱和度），避免艳俗
    const chroma = color.c * 1.08

    // 亮部略高，暗部提升更多
    const lightness = 0.82 + (color.l - 0.6) * 0.3

    const light = new Color('oklch', [lightness, chroma, Hue])

    return light.to('srgb').toString({ format: 'hex' })
  }
}

export const skinColorSwitch = new SkinColorSwitch()
