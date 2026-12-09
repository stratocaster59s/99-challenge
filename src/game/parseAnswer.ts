/**
 * ASR 後處理層:Web Speech 的原始文字 → 玩家想說的數字。
 * 分四層,由嚴到寬:
 *   1. 直接解析(阿拉伯數字 + 中文數字)
 *   2. 剝除贅詞後再解析(「答案是…」「等於…」)
 *   3. 同音、近音字校正後再解析(我是六 → 五十六)
 *   4. ㄕ/ㄙ 混淆容錯(十↔四 互換、開頭的「四十」與「十」互通)
 * 只要任一層解出正解就算答對。
 */

const CN_DIGIT: Record<string, number> = {
  零: 0, 〇: 0,
  一: 1, 壹: 1,
  二: 2, 兩: 2, 貳: 2,
  三: 3, 參: 3, 叁: 3,
  四: 4, 肆: 4,
  五: 5, 伍: 5,
  六: 6, 陸: 6,
  七: 7, 柒: 7,
  八: 8, 捌: 8,
  九: 9, 玖: 9,
}

const CN_CHAR_CLASS = /[零〇一壹二兩貳三參叁四肆五伍六陸七柒八捌九玖十拾]+/g

/**
 * 同音、近音誤辨字 → 數字字。每組涵蓋該音節的四個聲調,
 * 再加上辨識引擎常混淆的近音:ㄙ/ㄕ、ㄦ/ㄜ、ㄌ/ㄋ、ㄢ/ㄤ、ㄣ/ㄥ、
 * 送氣與不送氣(ㄅ/ㄆ、ㄐ/ㄑ)、ㄑ/ㄔ,以及「八」的聲母誤辨(ㄉㄚ、ㄏㄚ)。
 * 單獨一個字的語音最容易被辨成非數字的中文字(九→就、五→我),
 * 這張表越廣,單字答案的存活率越高。
 * 四與十各自成組,兩者之間的互換由第 4 層處理。
 */
export const HOMOPHONE_GROUPS: Array<[numeral: string, soundAlikes: string]> = [
  // ㄌㄧㄥ、ㄌㄧㄣ
  ['零', '林玲靈鈴凌陵齡領嶺令另伶羚菱聆綾臨鄰琳霖淋'],
  // ㄧ
  ['一', '醫衣依伊移易億異以已意義藝姨疑遺乙椅宜益亦憶譯議役翼逸誼毅抑溢儀怡倚蟻矣揖咦夷頤驛奕邑'],
  // ㄦ、ㄜ
  ['二', '而兒耳餌爾洱邇珥餓鵝額俄惡鄂噩扼厄娥蛾訛峨呃遏鱷愕'],
  // ㄙㄢ、ㄙㄤ、ㄕㄢ
  ['三', '山傘散衫繖桑喪嗓閃善扇刪杉珊煽陝擅膳'],
  // ㄙ
  ['四', '司思私死似寺斯絲撕嘶飼賜伺嗣巳俟祀泗駟廝鷥'],
  // ㄨ
  ['五', '我舞無吳武午烏屋霧誤悟物勿巫侮捂鵡嫵務戊塢晤兀鶩吾梧蕪蜈毋唔污汙嗚鎢誣鄔'],
  // ㄌㄧㄡ、ㄋㄧㄡ(另含 ㄌㄨ、ㄌㄩ)
  ['六', '留流劉柳溜瘤榴硫路綠遛琉餾鎦騮瀏鎏綹蹓牛妞扭紐鈕'],
  // ㄑㄧ、ㄔ
  ['七', '吃起期其氣旗妻棋齊器汽騎欺漆泣戚棲淒沏奇祈歧崎琪祺麒臍鰭岐琦啟乞企豈綺杞棄契砌迄憩遲池持尺齒赤斥翅恥馳癡痴弛'],
  // ㄅㄚ、ㄆㄚ、ㄉㄚ、ㄏㄚ
  ['八', '吧把爸巴拔罷壩芭疤靶叭扒笆跋霸耙粑鈀趴怕爬帕啪打大達答搭哈蛤'],
  // ㄐㄧㄡ、ㄑㄧㄡ
  ['九', '就酒久舊救糾揪究灸韭舅鳩疚咎臼廄赳啾鬮柩鷲球求秋丘邱囚裘酋'],
  // ㄕ
  ['十', '是時石食實事世市室式視試師施詩失史使濕屍蝕識氏示士仕柿逝勢誓適釋飾獅屎矢駛始嗜噬拭恃侍溼蝨'],
  // ㄌㄧㄤ
  ['兩', '量亮涼梁良輛糧樑諒晾倆'],
]

const HOMOPHONE: Record<string, string> = {}
for (const [numeral, soundAlikes] of HOMOPHONE_GROUPS) {
  for (const ch of soundAlikes) HOMOPHONE[ch] = numeral
}

/** 整句式的贅詞(長的在前,避免被短的截斷) */
const PHRASE_FILLERS = ['答案應該是', '我覺得是', '答案是', '應該是', '我覺得', '答案', '等於', '大概']

/** 語助詞。它們也可能是被辨錯的數字音(「呃」可能是「二」、「就是」可能是「九」),不一定能丟 */
const INTERJECTIONS = ['就是', '嗯', '呃', '喔', '啊']

function strip(text: string, fillers: string[]): string {
  let t = text
  for (const f of fillers) t = t.split(f).join(' ')
  return t
}

function stripFillers(text: string): string {
  return strip(strip(text, PHRASE_FILLERS), INTERJECTIONS)
}

/** 只剝整句式贅詞,語助詞留下來當成語音;「就是」的「是」視為引擎多補的字 */
function stripPhraseFillers(text: string): string {
  return strip(text, PHRASE_FILLERS).split('就是').join('就')
}

function mapHomophones(text: string): string {
  let out = ''
  for (const ch of text) out += HOMOPHONE[ch] ?? ch
  return out
}

/** 中文數字字串 → 數值,只涵蓋 0~99(答案最大 81) */
function cnToNumber(raw: string): number | null {
  const s = raw.replace(/拾/g, '十')
  if (!s) return null
  const idx = s.indexOf('十')
  if (idx === -1) {
    // 沒有「十」:逐字串接,例如「五六」→ 56(口語常省略「十」)
    let v = 0
    for (const ch of s) {
      const d = CN_DIGIT[ch]
      if (d === undefined) return null
      v = v * 10 + d
    }
    return v
  }
  const tensPart = s.slice(0, idx)
  const onesPart = s.slice(idx + 1)
  if (tensPart.length > 1 || onesPart.length > 1) return null
  const tens = tensPart === '' ? 1 : CN_DIGIT[tensPart]
  const ones = onesPart === '' ? 0 : CN_DIGIT[onesPart]
  if (tens === undefined || ones === undefined) return null
  return tens * 10 + ones
}

const MAX_WINDOW = 3 // 0~99 的中文讀法最長三個字(例:八十一)

/**
 * 在一段連續中文數字字元中找出「極大視窗」:本身可解析、
 * 且往左或往右多吃一個字就解析不了的子字串。
 * 這樣「七八五十六」會解出 56,而「四十二」不會誤生出 12。
 */
function maximalSpans(run: string): Array<[number, number]> {
  const spans: Array<[number, number]> = []
  for (let i = 0; i < run.length; i++) {
    for (let j = i + 1; j <= Math.min(run.length, i + MAX_WINDOW); j++) {
      if (cnToNumber(run.slice(i, j)) === null) continue
      const leftExtend = i > 0 && cnToNumber(run.slice(i - 1, j)) !== null
      const rightExtend = j < run.length && cnToNumber(run.slice(i, j + 1)) !== null
      if (!leftExtend && !rightExtend) spans.push([i, j])
    }
  }
  return spans
}

function cnRuns(text: string): string[] {
  return [...text.matchAll(CN_CHAR_CLASS)].map((m) => m[0])
}

/**
 * 連續說好幾個數字(先說錯再改口)時,引擎常把它們黏成一串:「46、56」→「4656」。
 * 答案最多兩位數,所以把三位以上的數字串拆回兩位一組;
 * 位數是奇數時,落單的個位數可能在最前面或最後面,兩種切法都算。
 */
function splitGluedDigits(digits: string): number[] {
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

/** 從一段文字抽出所有候選數字(阿拉伯 + 中文極大視窗) */
export function extractCandidates(text: string): number[] {
  const out: number[] = []
  // 引擎可能替黏在一起的數字加上千分位(「4,656」),先拿掉
  const plain = text.replace(/(\d),(?=\d{3}(?!\d))/g, '$1')
  for (const m of plain.matchAll(/\d+/g)) {
    out.push(parseInt(m[0], 10))
    // 同一個數字重複講(引擎黏成「66」)→ 也視為單一數字 6
    if (m[0].length > 1 && new Set(m[0]).size === 1) out.push(parseInt(m[0][0], 10))
    out.push(...splitGluedDigits(m[0]))
  }
  for (const run of cnRuns(plain)) {
    for (const [i, j] of maximalSpans(run)) {
      const v = cnToNumber(run.slice(i, j))
      if (v !== null) out.push(v)
    }
    // 中文版的重複講:「六六」→ 也視為 6,「十十」→ 也視為 10
    if (run.length > 1 && new Set(run).size === 1) {
      const v = cnToNumber(run[0])
      if (v !== null) out.push(v)
    }
    // 中文版的黏成一串:「四六五六」(省略「十」的 46、56)
    if (!/[十拾]/.test(run)) out.push(...splitGluedDigits([...run].map((ch) => CN_DIGIT[ch]).join('')))
  }
  return out
}

/** 0~99 的中文讀法(12 →「十二」、40 →「四十」) */
function numberToCn(n: number): string {
  const digits = '零一二三四五六七八九'
  if (n < 10) return digits[n]
  const tens = Math.floor(n / 10)
  const ones = n % 10
  return (tens === 1 ? '' : digits[tens]) + '十' + (ones === 0 ? '' : digits[ones])
}

/** 把 0~99 的阿拉伯數字換成中文讀法,讓引擎直接回傳的「12」也能進入語音容錯 */
function arabicToCn(text: string): string {
  return text.replace(/\d+/g, (m) => (m.length <= 2 ? ` ${numberToCn(parseInt(m, 10))} ` : m))
}

/** 對一個視窗產生 十↔四 互換的所有變體(shí/sì 容錯) */
function shiSiVariants(win: string): string[] {
  let variants = ['']
  for (const ch of win) {
    const choices = ch === '十' || ch === '四' ? ['十', '四'] : [ch]
    variants = variants.flatMap((v) => choices.map((c) => v + c))
  }
  return variants
}

/**
 * 整段只有 ㄕ/ㄙ 音(十、四)時,依音節數列出可能的數字。
 * 這類答案最容易被辨成「事實」「實施」這種解析不出數字的詞。
 */
function sibilantOnlyValues(run: string): number[] {
  const out: number[] = []
  // 同一個字重複 → 可能是單音節答案講了好幾次
  if (run.length === 1 || new Set(run).size === 1) out.push(4, 10)
  // 「四十」黏成一個音
  if (run.length === 1) out.push(40)
  if (run.length === 2) out.push(14, 40, 44)
  if (run.length === 3) out.push(44)
  return out
}

/** 第 4 層:ㄕ/ㄙ 混淆下,這段文字還可能代表哪些數字 */
function sibilantTolerantCandidates(text: string): number[] {
  const out: number[] = []
  const push = (s: string) => {
    const v = cnToNumber(s)
    if (v !== null) out.push(v)
  }
  for (const run of cnRuns(arabicToCn(text))) {
    if (/^[十四]+$/.test(run)) out.push(...sibilantOnlyValues(run))
    for (const [i, j] of maximalSpans(run)) {
      const span = run.slice(i, j)
      for (const v of shiSiVariants(span)) push(v)
      // 開頭的「四十」(ㄙˋ ㄕˊ)常被黏成一個「十」,反過來「十」也會被聽成「四十」
      if (span.startsWith('十')) push('四' + span)
      if (span.startsWith('四十')) push(span.slice(1))
    }
  }
  return out
}

/** 這段 ASR 文字是否等於正解 */
export function isCorrect(text: string, answer: number): boolean {
  // 第 1 層:原文直接解析
  if (extractCandidates(text).includes(answer)) return true
  // 第 2 層:剝贅詞
  const stripped = stripFillers(text)
  if (extractCandidates(stripped).includes(answer)) return true
  // 第 3 層:同音、近音字校正(語助詞分別以「丟掉」與「當成語音」兩種讀法嘗試)
  const readings = [stripped, stripPhraseFillers(text)].map(mapHomophones)
  if (readings.some((r) => extractCandidates(r).includes(answer))) return true
  // 第 4 層:ㄕ/ㄙ 混淆容錯
  return readings.some((r) => sibilantTolerantCandidates(r).includes(answer))
}

/** 給回饋畫面用:盡力解讀出玩家最可能說的數字 */
export function interpret(text: string): number | null {
  // 先用校正後的全文解讀(「我是六」→ 56),取最後一個數字(口訣的結尾才是答案)
  const mapped = extractCandidates(mapHomophones(stripFillers(text)))
  if (mapped.length) return mapped[mapped.length - 1]
  const direct = extractCandidates(text)
  if (direct.length) return direct[direct.length - 1]
  return null
}
