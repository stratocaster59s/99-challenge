import { describe, expect, it } from 'vitest'
import { useFakeBrowserStorage } from '../test/fakeBrowser'
import { STRINGS } from './strings'
import { LANGS, loadLang, resolveLang, saveLang } from './lang'

describe('resolveLang', () => {
  it('存過的選擇優先', () => {
    expect(resolveLang('en', 'zh-TW')).toBe('en')
    expect(resolveLang('zh', 'en-US')).toBe('zh')
  })

  it('沒存過時依瀏覽器語言:中文系用中文,其餘用英文', () => {
    expect(resolveLang(null, 'zh-TW')).toBe('zh')
    expect(resolveLang(null, 'zh-Hans-CN')).toBe('zh')
    expect(resolveLang(null, 'en-GB')).toBe('en')
    expect(resolveLang(null, 'ja-JP')).toBe('en')
  })

  it('無效的值視為沒存過', () => {
    expect(resolveLang('fr', 'zh-TW')).toBe('zh')
    expect(resolveLang('', undefined)).toBe('zh')
  })
})

describe('loadLang / saveLang', () => {
  useFakeBrowserStorage()

  it('存過的語言下次還在', () => {
    saveLang('en')
    expect(loadLang()).toBe('en')
  })
})

describe('文字表', () => {
  it('每種語言都有五個場景名稱,並指定辨識語言', () => {
    for (const lang of LANGS) {
      expect(STRINGS[lang].themeNames).toHaveLength(5)
      expect(STRINGS[lang].speechLang).toMatch(/^[a-z]{2}-[A-Z]{2}$/)
    }
    expect(STRINGS.zh.speechLang).toBe('zh-TW')
    expect(STRINGS.en.speechLang).toBe('en-US')
  })
})
