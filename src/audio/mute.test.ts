import { describe, expect, it } from 'vitest'
import { useFakeBrowserStorage } from '../test/fakeBrowser'
import { loadMuted, saveMuted } from './mute'
import { isMuted, setMuted } from './sfx'

describe('靜音設定', () => {
  useFakeBrowserStorage()

  it('沒存過時不靜音', () => {
    expect(loadMuted()).toBe(false)
  })

  it('存過的選擇下次沿用', () => {
    saveMuted(true)
    expect(loadMuted()).toBe(true)
    saveMuted(false)
    expect(loadMuted()).toBe(false)
  })
})

describe('音效模組的靜音開關', () => {
  it('可以切換並查詢', () => {
    setMuted(true)
    expect(isMuted()).toBe(true)
    setMuted(false)
    expect(isMuted()).toBe(false)
  })
})
