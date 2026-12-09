/**
 * 辨識文字裡的阿拉伯數字 → 候選答案。各語言的答案解析共用。
 */

/** 引擎可能替黏在一起的數字加上千分位(「4,656」),比對前先拿掉 */
export function stripThousandsSeparators(text: string): string {
  return text.replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
}

/**
 * 連續說好幾個數字(先說錯再改口)時,引擎常把它們黏成一串:「46、56」→「4656」。
 * 答案最多兩位數,所以把三位以上的數字串拆回兩位一組;
 * 位數是奇數時,落單的個位數可能在最前面或最後面,兩種切法都算。
 */
export function splitGluedDigits(digits: string): number[] {
  if (digits.length < 3) return []
  const odd = digits.length % 2
  const out: number[] = []
  for (const lead of odd ? [0, 1] : [0]) {
    if (lead) out.push(parseInt(digits[0], 10))
    for (let i = lead; i + 2 <= digits.length; i += 2) {
      if (digits[i] !== '0') out.push(parseInt(digits.slice(i, i + 2), 10))
    }
    if (odd && !lead) out.push(parseInt(digits[digits.length - 1], 10))
  }
  return out
}

/** 一串阿拉伯數字可能代表的答案:本身、重複講同一個數字、黏在一起的多個數字 */
export function digitStringCandidates(digits: string): number[] {
  const out = [parseInt(digits, 10)]
  // 同一個數字重複講(引擎黏成「66」)→ 也視為單一數字 6
  if (digits.length > 1 && new Set(digits).size === 1) out.push(parseInt(digits[0], 10))
  out.push(...splitGluedDigits(digits))
  return out
}
