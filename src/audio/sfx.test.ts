import { describe, expect, it } from 'vitest'
import { FEEDBACK_MS } from '../game/feedbackTiming'
import { CORRECT_NOTES, WRONG_NOTES, soundLengthMs } from './sfx'

describe('音效要在下一題開始收音前播完', () => {
  for (const mode of ['classic', 'rush'] as const) {
    it(`${mode}:答對音效不超過答對後的停留時間`, () => {
      expect(soundLengthMs(CORRECT_NOTES[mode])).toBeLessThanOrEqual(FEEDBACK_MS[mode].correct)
    })
    it(`${mode}:答錯音效不超過答錯後的停留時間`, () => {
      expect(soundLengthMs(WRONG_NOTES)).toBeLessThanOrEqual(FEEDBACK_MS[mode].wrong)
    })
  }

  it('soundLengthMs 取最晚結束的那個音', () => {
    expect(
      soundLengthMs([
        { freq: 440, at: 0, dur: 0.5, type: 'sine', peak: 0.1 },
        { freq: 880, at: 0.2, dur: 0.4, type: 'sine', peak: 0.1 },
      ]),
    ).toBe(600)
  })
})
