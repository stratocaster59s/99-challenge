/**
 * 英文版的 ASR 後處理:辨識文字 → 玩家想說的數字。
 * 分三層,由嚴到寬:
 *   1. 直接解析(阿拉伯數字 + 英文數字單字)
 *   2. 同音字校正後再解析(for → four、ate → eight)
 *   3. -teen 與 -ty 互通(fourteen ↔ forty)
 * 只要任一層解出正解就算答對。
 */
import { digitStringCandidates, stripThousandsSeparators } from './digits'

const ONES: Record<string, number> = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
}

const TEENS: Record<string, number> = {
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15,
  sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
}

const TENS: Record<string, number> = {
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
}

/**
 * 同音、近音誤辨字 → 數字單字。
 * 單獨一個音節最容易被辨成一般單字(four → for、eight → ate)。
 */
export const SOUND_ALIKE_GROUPS: Array<[numberWord: string, soundAlikes: string[]]> = [
  ['one', ['won', 'wan', 'wun']],
  ['two', ['to', 'too', 'tu', 'tew']],
  ['three', ['tree', 'free', 'thee', 'sri']],
  ['four', ['for', 'fore', 'foe', 'fours']],
  ['five', ['fife', 'hive', 'fi', 'fives']],
  ['six', ['sex', 'sick', 'sicks', 'sics', 'sixth']],
  ['seven', ['sven', 'heaven', 'sevens']],
  ['eight', ['ate', 'ait', 'eat', 'hate', 'eights']],
  ['nine', ['nein', 'mine', 'nigh', 'nines']],
  ['ten', ['tan', 'tin', 'then', 'den', 'tens']],
  ['twelve', ['twelfth', 'shelve']],
  ['forty', ['fourty']],
]

const SOUND_ALIKE: Record<string, string> = {}
for (const [numberWord, soundAlikes] of SOUND_ALIKE_GROUPS) {
  for (const w of soundAlikes) SOUND_ALIKE[w] = numberWord
}

function tokenize(text: string): string[] {
  return stripThousandsSeparators(text).toLowerCase().match(/[a-z]+|\d+/g) ?? []
}

/**
 * 依序抽出所有候選數字。「forty two」取整個 42,不會另外生出 40 或 2;
 * 其他不認得的單字(the、is、equals)直接略過。
 */
function candidates(tokens: string[]): number[] {
  const out: number[] = []
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]
    if (/^\d+$/.test(t)) {
      out.push(...digitStringCandidates(t))
    } else if (t in TENS) {
      const ones = ONES[tokens[i + 1]]
      if (ones) {
        out.push(TENS[t] + ones)
        i++
      } else {
        out.push(TENS[t])
      }
    } else if (t in ONES) {
      out.push(ONES[t])
    } else if (t in TEENS) {
      out.push(TEENS[t])
    }
  }
  return out
}

function mapSoundAlikes(tokens: string[]): string[] {
  return tokens.map((t) => SOUND_ALIKE[t] ?? t)
}

/** -teen 與 -ty 是英文數字最常見的誤辨:13~19 ↔ 30~90 */
function teenTyCounterpart(n: number): number | null {
  if (n >= 13 && n <= 19) return (n - 10) * 10
  if (n >= 30 && n <= 90 && n % 10 === 0) return n / 10 + 10
  return null
}

/** 這段 ASR 文字是否等於正解 */
export function isCorrect(text: string, answer: number): boolean {
  const tokens = tokenize(text)
  // 第 1 層:原文直接解析
  if (candidates(tokens).includes(answer)) return true
  // 第 2 層:同音字校正
  const mapped = candidates(mapSoundAlikes(tokens))
  if (mapped.includes(answer)) return true
  // 第 3 層:-teen / -ty 互通
  return mapped.some((n) => teenTyCounterpart(n) === answer)
}

/** 給回饋畫面用:盡力解讀出玩家最可能說的數字(最後說的那個) */
export function interpret(text: string): number | null {
  const heard = candidates(mapSoundAlikes(tokenize(text)))
  return heard.length ? heard[heard.length - 1] : null
}
