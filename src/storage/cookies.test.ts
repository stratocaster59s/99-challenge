import { describe, expect, it } from 'vitest'
import { useFakeBrowserStorage } from '../test/fakeBrowser'
import { buildCookie, getCookie, readCookie, setCookie } from './cookies'

describe('readCookie', () => {
  it('從 cookie 字串取出指定名稱的值', () => {
    expect(readCookie('b', 'a=1; b=2; c=3')).toBe('2')
  })

  it('還原編碼過的值', () => {
    expect(readCookie('k', `k=${encodeURIComponent('{"a":"x;y"}')}`)).toBe('{"a":"x;y"}')
  })

  it('找不到時回傳 null,且不會誤認名稱相近的 cookie', () => {
    expect(readCookie('tables', 'my-tables=123')).toBeNull()
    expect(readCookie('tables', '')).toBeNull()
  })

  it('壞掉的編碼視為沒有值', () => {
    expect(readCookie('k', 'k=%E0%A4%A')).toBeNull()
  })
})

describe('buildCookie', () => {
  it('值會編碼,並帶上長效期與站內路徑', () => {
    const c = buildCookie('k', 'a;b')
    expect(c.startsWith('k=a%3Bb;')).toBe(true)
    expect(c).toMatch(/max-age=\d+/)
    expect(c).toContain('path=/')
    expect(c).toContain('samesite=lax')
  })
})

describe('getCookie / setCookie', () => {
  useFakeBrowserStorage()

  it('寫入後讀得回來', () => {
    setCookie('k', '中文 值')
    expect(getCookie('k')).toBe('中文 值')
  })
})
