import { describe, expect, it } from 'vitest'
import { useFakeBrowserStorage } from '../test/fakeBrowser'
import { loadBoard, recordScore } from './leaderboard'

describe('排行榜', () => {
  const { jar, local } = useFakeBrowserStorage()

  it('沒有紀錄時是空榜', () => {
    expect(loadBoard()).toEqual({ classic: [], rush: [] })
  })

  it('成績寫進 cookie,重新載入還在', () => {
    const { rank } = recordScore('rush', 12, 3)
    expect(rank).toBe(1)
    expect(jar.has('99-leaderboard')).toBe(true)
    const board = loadBoard()
    expect(board.rush).toHaveLength(1)
    expect(board.rush[0]).toMatchObject({ score: 12, level: 3 })
    expect(board.classic).toEqual([])
  })

  it('依分數排序,每個模式只留前 10 名', () => {
    for (let s = 1; s <= 12; s++) recordScore('classic', s, 1)
    const { classic } = loadBoard()
    expect(classic.map((e) => e.score)).toEqual([12, 11, 10, 9, 8, 7, 6, 5, 4, 3])
    expect(recordScore('classic', 1, 1).rank).toBeNull()
  })

  it('兩個模式都滿榜時,cookie 仍在單一 cookie 的大小限制內', () => {
    for (let s = 1; s <= 10; s++) {
      recordScore('classic', 80 + s, 10)
      recordScore('rush', 80 + s, 10)
    }
    expect(`99-leaderboard=${jar.get('99-leaderboard')}`.length).toBeLessThan(4096)
  })

  it('cookie 沒有紀錄時,沿用 localStorage 的既有紀錄', () => {
    local.set(
      '99-leaderboard',
      JSON.stringify({ classic: [{ score: 30, level: 4, date: '2026-06-11T07:00:00.000Z' }], rush: [] }),
    )
    expect(loadBoard().classic[0]).toMatchObject({ score: 30, level: 4 })
    recordScore('classic', 5, 1)
    expect(loadBoard().classic.map((e) => e.score)).toEqual([30, 5])
  })

  it('壞掉的資料視為空榜', () => {
    jar.set('99-leaderboard', 'not-json')
    expect(loadBoard()).toEqual({ classic: [], rush: [] })
  })
})
