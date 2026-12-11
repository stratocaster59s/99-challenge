import { describe, expect, it } from 'vitest'
import { appendDebugLine, DEBUG_LOG_MAX, formatDebugLine, playOptions } from './playOptions'

describe('playOptions:網址參數決定的實驗性選項', () => {
  it('沒有參數:不提早收音、不顯示診斷面板', () => {
    expect(playOptions('')).toEqual({ earlyListen: false, debug: false })
  })

  it('?early=1 啟用提早收音', () => {
    expect(playOptions('?early=1')).toEqual({ earlyListen: true, debug: false })
  })

  it('?debug=1 顯示診斷面板,可與 early 併用', () => {
    expect(playOptions('?debug=1&early=1')).toEqual({ earlyListen: true, debug: true })
  })

  it('其他值一律視為關閉', () => {
    expect(playOptions('?early=0&debug=yes')).toEqual({ earlyListen: false, debug: false })
  })
})

describe('診斷面板的紀錄', () => {
  it('每行是「距題目顯示的毫秒數 事件 細節」', () => {
    expect(formatDebugLine(1234.6, 'result', '8 | 爸')).toBe('+1235 result 8 | 爸')
    expect(formatDebugLine(0, 'start')).toBe('+0 start')
  })

  it('只保留最近的幾行', () => {
    let log: string[] = []
    for (let i = 0; i < DEBUG_LOG_MAX + 5; i++) log = appendDebugLine(log, `line ${i}`)
    expect(log).toHaveLength(DEBUG_LOG_MAX)
    expect(log[0]).toBe('line 5')
    expect(log[log.length - 1]).toBe(`line ${DEBUG_LOG_MAX + 4}`)
  })
})
