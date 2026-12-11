/** 各語言的介面文字與語音辨識設定 */
import type { Lang } from './lang'

export interface Strings {
  /** 語言切換鈕上顯示的名稱 */
  langName: string
  /** Web Speech API 的辨識語言 */
  speechLang: string
  /** <html lang> */
  htmlLang: string

  title: string
  subtitle: string
  unsupported: string
  unsupportedHint: string
  micHint: string
  micBlockedTitle: string
  micBlockedDesc: string
  retryMic: string
  errorCode: (code: string) => string

  classic: string
  classicDesc: string
  rush: string
  rushDesc: string
  best: (score: number) => string
  score: (n: number) => string

  tablesLegend: string
  tablesAll: string
  tablesSome: (tables: number[]) => string

  leaderboard: string
  boardClassic: string
  boardRush: string
  noRecords: string
  close: string

  ready: string
  sayAnswer: string
  done: string
  skip: string
  heard: (text: string) => string
  interpretedAs: (n: number) => string
  heardNothing: string
  correctAnswer: (a: number, b: number, answer: number) => string

  /** 前五關的場景名稱 */
  themeNames: string[]
  /** 第六關起程序化生成的場景 */
  realm: (level: number) => string
  levelUp: (level: number) => string
  perQuestion: (seconds: number) => string

  timeUp: string
  journeyEnd: string
  rushResult: (score: number) => string
  classicResult: (level: number, score: number) => string
  newRecord: string
  rank: (n: number) => string
  playAgain: string
  home: string

  homeAria: string
  muteAria: string
  unmuteAria: string
  confirmHomeTitle: string
  confirmHomeDesc: string
  resume: string
  backHome: string
}

const zh: Strings = {
  langName: '中文',
  speechLang: 'zh-TW',
  htmlLang: 'zh-Hant',

  title: '九九・聲之谷',
  subtitle: '看題目,開口說答案。',
  unsupported: '這個瀏覽器不支援語音辨識(Web Speech API)。',
  unsupportedHint: '請改用 Chrome、Edge 或 Safari 開啟。',
  micHint: '按下後請允許使用麥克風',
  micBlockedTitle: '麥克風沒有回應',
  micBlockedDesc: '請確認已允許這個網站使用麥克風,再試一次。',
  retryMic: '再試一次',
  errorCode: (code) => `錯誤代碼:${code}`,

  classic: '經典模式',
  classicDesc: '每答對十題登上一層新的山谷,時限越來越短',
  rush: '極限模式 ⏱ 60 秒',
  rushDesc: '一分鐘內盡量答,答對馬上換下一題,不扣命',
  best: (score) => `最高 ${score} 題`,
  score: (n) => `${n} 題`,

  tablesLegend: '練習範圍',
  tablesAll: '全部都練,範圍隨等級逐步加大',
  tablesSome: (tables) => `只練 ${tables.join('、')} 的乘法(× 1 到 9)`,

  leaderboard: '排行榜',
  boardClassic: '經典',
  boardRush: '極限 60s',
  noRecords: '尚無紀錄',
  close: '關閉',

  ready: '準備⋯',
  sayAnswer: '請說出答案⋯',
  done: '✓ 作答完畢',
  skip: '跳過此題 →',
  heard: (text) => `聽到:「${text}」`,
  interpretedAs: (n) => ` → 解讀為 ${n}`,
  heardNothing: '沒有聽到答案',
  correctAnswer: (a, b, answer) => `正解 ${a} × ${b} = ${answer}`,

  themeNames: ['黎明峽谷', '蜜桃神殿', '青瓷水都', '黃昏迴廊', '星夜高塔'],
  realm: (level) => `第 ${level} 境`,
  levelUp: (level) => `登上 Lv.${level}`,
  perQuestion: (seconds) => `每題 ${seconds} 秒`,

  timeUp: '時間到',
  journeyEnd: '旅程結束',
  rushResult: (score) => `60 秒內答對 ${score} 題`,
  classicResult: (level, score) => `抵達 Lv.${level} ・ 共答對 ${score} 題`,
  newRecord: '★ 新紀錄!',
  rank: (n) => `排行榜 第 ${n} 名`,
  playAgain: '再挑戰一次',
  home: '回首頁',

  homeAria: '返回首頁',
  muteAria: '關閉音效',
  unmuteAria: '開啟音效',
  confirmHomeTitle: '要返回首頁嗎?',
  confirmHomeDesc: '目前的進度會消失,不會留下紀錄。',
  resume: '繼續遊戲',
  backHome: '返回首頁',
}

const en: Strings = {
  langName: 'English',
  speechLang: 'en-US',
  htmlLang: 'en',

  title: 'Echo Valley',
  subtitle: 'Times tables, answered out loud.',
  unsupported: 'This browser does not support speech recognition (Web Speech API).',
  unsupportedHint: 'Please open the game in Chrome, Edge or Safari.',
  micHint: 'Allow microphone access when asked',
  micBlockedTitle: 'Microphone not responding',
  micBlockedDesc: 'Check that this site is allowed to use the microphone, then try again.',
  retryMic: 'Try again',
  errorCode: (code) => `Error code: ${code}`,

  classic: 'Classic',
  classicDesc: 'Every ten correct answers takes you to a new valley, with less time per question',
  rush: 'Rush ⏱ 60 s',
  rushDesc: 'Answer as many as you can in one minute. No lives lost',
  best: (score) => `Best: ${score}`,
  score: (n) => `${n} correct`,

  tablesLegend: 'Tables to practise',
  tablesAll: 'All tables. The range grows as you level up',
  tablesSome: (tables) => `Only the ${tables.join(', ')} times table${tables.length > 1 ? 's' : ''} (× 1 to 9)`,

  leaderboard: 'Leaderboard',
  boardClassic: 'Classic',
  boardRush: 'Rush 60 s',
  noRecords: 'No scores yet',
  close: 'Close',

  ready: 'Ready…',
  sayAnswer: 'Say the answer…',
  done: '✓ Done',
  skip: 'Skip →',
  heard: (text) => `Heard: "${text}"`,
  interpretedAs: (n) => ` → taken as ${n}`,
  heardNothing: 'No answer heard',
  correctAnswer: (a, b, answer) => `Answer: ${a} × ${b} = ${answer}`,

  themeNames: ['Dawn Canyon', 'Peach Temple', 'Celadon Harbour', 'Twilight Cloister', 'Starlit Tower'],
  realm: (level) => `Realm ${level}`,
  levelUp: (level) => `Level ${level}`,
  perQuestion: (seconds) => `${seconds} s per question`,

  timeUp: "Time's up",
  journeyEnd: 'Journey over',
  rushResult: (score) => `${score} correct in 60 seconds`,
  classicResult: (level, score) => `Reached Lv.${level} · ${score} correct`,
  newRecord: '★ New record!',
  rank: (n) => `Leaderboard rank ${n}`,
  playAgain: 'Play again',
  home: 'Home',

  homeAria: 'Back to home',
  muteAria: 'Mute sound',
  unmuteAria: 'Unmute sound',
  confirmHomeTitle: 'Go back to home?',
  confirmHomeDesc: 'Your progress in this game will be lost and not recorded.',
  resume: 'Keep playing',
  backHome: 'Go home',
}

export const STRINGS: Record<Lang, Strings> = { zh, en }
