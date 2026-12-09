/**
 * 判定時機:辨識引擎在玩家說話途中會不斷回傳中途結果,
 * 多數答案一聽到正解就可以判對;但整十的答案(「二十」、twenty)剛好是
 * 其他數字讀法的開頭(「二十四」、twenty four),要等這句話說完才知道是不是正解。
 */
import type { Lang } from '../i18n/lang'
import { ANSWER_PARSERS } from './answerParsers'

/** 中途聽到整十的正解後,等這麼久沒有再變化才判對 */
export const SETTLE_MS = 600

export type MatchDecision =
  | 'none' // 沒聽到正解,繼續聽
  | 'confirm' // 判對
  | 'hold' // 聽到正解,但後面可能還有字,先等

function isPrefixOfLongerNumber(answer: number): boolean {
  return answer % 10 === 0
}

/**
 * @param alternatives 整段語音的多個候選讀法
 * @param utteranceFinal 引擎是否已把目前聽到的內容全部定稿
 */
export function matchDecision(
  lang: Lang,
  alternatives: string[],
  answer: number,
  utteranceFinal: boolean,
): MatchDecision {
  const { isCorrect } = ANSWER_PARSERS[lang]
  if (!alternatives.some((t) => isCorrect(t, answer))) return 'none'
  if (utteranceFinal || !isPrefixOfLongerNumber(answer)) return 'confirm'
  return 'hold'
}
