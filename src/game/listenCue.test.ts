import { describe, expect, it } from 'vitest'
import { cueReady, MIC_WAIT_MAX_MS, MIN_SHOW_MS } from './listenCue'

describe('cueReady:什麼時候顯示「請作答」的提示', () => {
  it('麥克風已在收音,但題目亮相時間還沒到:不顯示', () => {
    expect(cueReady('classic', MIN_SHOW_MS.classic - 1, true)).toBe(false)
    expect(cueReady('rush', MIN_SHOW_MS.rush - 1, true)).toBe(false)
  })

  it('亮相時間到了且麥克風已在收音:顯示', () => {
    expect(cueReady('classic', MIN_SHOW_MS.classic, true)).toBe(true)
    expect(cueReady('rush', MIN_SHOW_MS.rush, true)).toBe(true)
  })

  it('亮相時間到了但麥克風還沒開始收音:繼續等', () => {
    expect(cueReady('classic', MIN_SHOW_MS.classic, false)).toBe(false)
    expect(cueReady('rush', MIN_SHOW_MS.rush + 200, false)).toBe(false)
  })

  it('引擎遲遲沒有回報開始收音:等到上限就照常顯示,不會卡住', () => {
    expect(cueReady('classic', MIC_WAIT_MAX_MS - 1, false)).toBe(false)
    expect(cueReady('classic', MIC_WAIT_MAX_MS, false)).toBe(true)
    expect(cueReady('rush', MIC_WAIT_MAX_MS, false)).toBe(true)
  })
})
