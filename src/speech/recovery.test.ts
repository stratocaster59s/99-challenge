import { describe, expect, it } from 'vitest'
import { MAX_START_FAILURES, recoveryStep } from './recovery'

describe('recoveryStep:辨識結束後要怎麼接續', () => {
  it('沒有錯誤(靜音自行結束):立刻續聽', () => {
    expect(recoveryStep(undefined, 0)).toEqual({ kind: 'restart', delayMs: 0 })
  })

  it('因為沒聽到聲音而結束:立刻續聽,不算失敗', () => {
    expect(recoveryStep('no-speech', 0)).toEqual({ kind: 'restart', delayMs: 0 })
  })

  it('啟動失敗:隔一段時間再試,而且越等越久', () => {
    const first = recoveryStep('not-allowed', 1)
    const second = recoveryStep('not-allowed', 2)
    expect(first.kind).toBe('restart')
    expect(second.kind).toBe('restart')
    if (first.kind !== 'restart' || second.kind !== 'restart') return
    expect(first.delayMs).toBeGreaterThan(0)
    expect(second.delayMs).toBeGreaterThan(first.delayMs)
  })

  it('連續失敗達上限:放棄,交給玩家決定', () => {
    expect(recoveryStep('not-allowed', MAX_START_FAILURES)).toEqual({ kind: 'giveUp' })
    expect(recoveryStep('audio-capture', MAX_START_FAILURES)).toEqual({ kind: 'giveUp' })
    expect(recoveryStep('network', MAX_START_FAILURES + 1)).toEqual({ kind: 'giveUp' })
  })
})
