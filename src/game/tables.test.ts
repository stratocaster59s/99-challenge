import { describe, expect, it } from 'vitest'
import { useFakeBrowserStorage } from '../test/fakeBrowser'
import { ALL_TABLES, loadTables, parseTables, saveTables, toggleTable } from './tables'

describe('parseTables', () => {
  it('沒有設定時預設全選', () => {
    expect(parseTables(null)).toEqual(ALL_TABLES)
    expect(ALL_TABLES).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9])
  })

  it('解析後去重並排序', () => {
    expect(parseTables('7227')).toEqual([2, 7])
  })

  it('無效內容退回全選', () => {
    expect(parseTables('')).toEqual(ALL_TABLES)
    expect(parseTables('abc0')).toEqual(ALL_TABLES)
  })
})

describe('toggleTable', () => {
  it('勾選與取消', () => {
    expect(toggleTable([2, 3], 5)).toEqual([2, 3, 5])
    expect(toggleTable([2, 3], 3)).toEqual([2])
  })

  it('至少保留一個', () => {
    expect(toggleTable([4], 4)).toEqual([4])
  })
})

describe('loadTables / saveTables', () => {
  useFakeBrowserStorage()

  it('第一次來是全選', () => {
    expect(loadTables()).toEqual(ALL_TABLES)
  })

  it('存過的設定下次還在', () => {
    saveTables([2, 7, 9])
    expect(loadTables()).toEqual([2, 7, 9])
  })
})
