/** 各語言的答案解析:辨識文字是不是正解、最可能是哪個數字 */
import type { Lang } from '../i18n/lang'
import * as en from './parseAnswerEn'
import * as zh from './parseAnswerZh'

interface AnswerParser {
  isCorrect: (text: string, answer: number) => boolean
  interpret: (text: string) => number | null
}

export const ANSWER_PARSERS: Record<Lang, AnswerParser> = { zh, en }
