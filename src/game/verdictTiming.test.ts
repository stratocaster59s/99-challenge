import { describe, expect, it } from 'vitest'
import { matchDecision } from './verdictTiming'

describe('matchDecision', () => {
  it('沒有任何候選是正解:不判定', () => {
    expect(matchDecision(['24', '二十四'], 20, false)).toBe('none')
    expect(matchDecision(['24'], 20, true)).toBe('none')
  })

  it('一般答案在中途結果就立刻判對', () => {
    expect(matchDecision(['56'], 56, false)).toBe('confirm')
    expect(matchDecision(['六'], 6, false)).toBe('confirm')
    expect(matchDecision(['十二'], 12, false)).toBe('confirm')
  })

  it('整十的答案在中途結果先等一下,後面可能還有個位數', () => {
    expect(matchDecision(['20'], 20, false)).toBe('hold')
    expect(matchDecision(['二十'], 20, false)).toBe('hold')
    expect(matchDecision(['十'], 10, false)).toBe('hold')
    expect(matchDecision(['三十'], 30, false)).toBe('hold')
    expect(matchDecision(['是'], 40, false)).toBe('hold')
  })

  it('整十的答案在這句話定稿後判對', () => {
    expect(matchDecision(['20'], 20, true)).toBe('confirm')
    expect(matchDecision(['十'], 10, true)).toBe('confirm')
  })

  it('候選中任一個是正解就算', () => {
    expect(matchDecision(['愛時', '二十'], 20, true)).toBe('confirm')
  })
})
