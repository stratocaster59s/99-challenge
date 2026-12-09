import { ALL_TABLES } from './tables'

export interface Question {
  a: number
  b: number
  answer: number
}

function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

interface DeckOptions {
  /** 勾選的被乘數,預設全選 */
  tables?: number[]
  /** 過濾掉答案太小的題目(個位數的單音節答案很難辨識) */
  minAnswer?: number
}

function upTo(max: number): number[] {
  return ALL_TABLES.filter((n) => n <= max)
}

/**
 * 洗牌牌堆:把所有題目組合洗亂,依序發完才重洗,
 * 保證一整輪內不會出現重複題目。
 * 全選時依等級漸進(Lv1 出 1~5、Lv2 出 1~7、Lv3 起出 1~9);
 * 只勾部分時是指定練習,勾選的被乘數 × 1~9 從第一關就全部出現。
 * Lv5 起 6~9 互乘的難題以雙倍權重入堆。
 * 範圍內沒有任何題目達到 minAnswer 時,不套用這個過濾。
 */
export function buildDeck(level: number, { tables = ALL_TABLES, minAnswer = 0 }: DeckOptions = {}): Question[] {
  const levelMax = level <= 1 ? 5 : level === 2 ? 7 : 9
  const custom = tables.length < ALL_TABLES.length
  const multiplicands = custom ? tables : upTo(levelMax)
  const multipliers = custom ? ALL_TABLES : upTo(levelMax)
  const all: Question[] = []
  for (const a of multiplicands) {
    for (const b of multipliers) {
      all.push({ a, b, answer: a * b })
      if (level >= 5 && a >= 6 && b >= 6) all.push({ a, b, answer: a * b })
    }
  }
  const bigEnough = all.filter((q) => q.answer >= minAnswer)
  return shuffle(bigEnough.length ? bigEnough : all)
}
