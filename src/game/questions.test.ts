import { describe, expect, it } from 'vitest'
import { buildDeck } from './questions'

const pairs = (deck: Array<{ a: number; b: number }>) =>
  [...new Set(deck.map((q) => `${q.a}x${q.b}`))].sort()

describe('buildDeck', () => {
  it('答案等於兩數相乘', () => {
    for (const q of buildDeck(3)) expect(q.answer).toBe(q.a * q.b)
  })

  it('全選時依等級漸進:Lv1 出 1~5、Lv2 出 1~7、Lv3 起出 1~9', () => {
    expect(pairs(buildDeck(1))).toHaveLength(25)
    expect(Math.max(...buildDeck(1).flatMap((q) => [q.a, q.b]))).toBe(5)
    expect(pairs(buildDeck(2))).toHaveLength(49)
    expect(pairs(buildDeck(3))).toHaveLength(81)
    expect(Math.min(...buildDeck(3).flatMap((q) => [q.a, q.b]))).toBe(1)
  })

  it('只勾 2 時,第一關就出 2×1 到 2×9', () => {
    expect(pairs(buildDeck(1, { tables: [2] }))).toEqual([
      '2x1', '2x2', '2x3', '2x4', '2x5', '2x6', '2x7', '2x8', '2x9',
    ])
  })

  it('勾多個時只出勾選的被乘數', () => {
    const deck = buildDeck(1, { tables: [3, 8] })
    expect(pairs(deck)).toHaveLength(18)
    expect(new Set(deck.map((q) => q.a))).toEqual(new Set([3, 8]))
  })

  it('minAnswer 濾掉答案太小的題目', () => {
    const deck = buildDeck(3, { minAnswer: 11 })
    expect(deck.length).toBeGreaterThan(0)
    expect(Math.min(...deck.map((q) => q.answer))).toBeGreaterThanOrEqual(11)
  })

  it('範圍內沒有夠大的答案時,不套用 minAnswer', () => {
    expect(pairs(buildDeck(3, { tables: [1], minAnswer: 11 }))).toHaveLength(9)
  })

  it('Lv5 起 6~9 互乘的題目雙倍入堆', () => {
    const deck = buildDeck(5)
    expect(deck.filter((q) => q.a === 7 && q.b === 8)).toHaveLength(2)
    expect(deck.filter((q) => q.a === 2 && q.b === 8)).toHaveLength(1)
  })
})
