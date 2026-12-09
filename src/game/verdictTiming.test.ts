import { describe, expect, it } from 'vitest'
import { matchDecision } from './verdictTiming'

describe('matchDecision', () => {
  it('沒有任何候選是正解:不判定', () => {
    expect(matchDecision('zh', ['24', '二十四'], 20, false)).toBe('none')
    expect(matchDecision('zh', ['24'], 20, true)).toBe('none')
  })

  it('一般答案在中途結果就立刻判對', () => {
    expect(matchDecision('zh', ['56'], 56, false)).toBe('confirm')
    expect(matchDecision('zh', ['六'], 6, false)).toBe('confirm')
    expect(matchDecision('zh', ['十二'], 12, false)).toBe('confirm')
  })

  it('整十的答案在中途結果先等一下,後面可能還有個位數', () => {
    expect(matchDecision('zh', ['20'], 20, false)).toBe('hold')
    expect(matchDecision('zh', ['二十'], 20, false)).toBe('hold')
    expect(matchDecision('zh', ['十'], 10, false)).toBe('hold')
    expect(matchDecision('zh', ['三十'], 30, false)).toBe('hold')
    expect(matchDecision('zh', ['是'], 40, false)).toBe('hold')
  })

  it('整十的答案在這句話定稿後判對', () => {
    expect(matchDecision('zh', ['20'], 20, true)).toBe('confirm')
    expect(matchDecision('zh', ['十'], 10, true)).toBe('confirm')
  })

  it('候選中任一個是正解就算', () => {
    expect(matchDecision('zh', ['愛時', '二十'], 20, true)).toBe('confirm')
  })

  it('英文同樣適用', () => {
    expect(matchDecision('en', ['twenty'], 20, false)).toBe('hold')
    expect(matchDecision('en', ['twenty four'], 20, false)).toBe('none')
    expect(matchDecision('en', ['fifty six'], 56, false)).toBe('confirm')
    expect(matchDecision('en', ['二十'], 20, true)).toBe('none')
  })
})
