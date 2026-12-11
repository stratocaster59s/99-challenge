/**
 * 由網址參數開啟的實驗性選項,用來在實機上比較與排查語音辨識:
 * - ?early=1 題目一顯示就開始收音(預設是題目亮相後才開始)
 * - ?debug=1 在畫面下方列出辨識引擎的事件紀錄
 */
export interface PlayOptions {
  earlyListen: boolean
  debug: boolean
}

export function playOptions(search: string): PlayOptions {
  const params = new URLSearchParams(search)
  return {
    earlyListen: params.get('early') === '1',
    debug: params.get('debug') === '1',
  }
}

/** 診斷面板最多保留的行數 */
export const DEBUG_LOG_MAX = 16

/** @param sinceShownMs 距離這一題顯示經過的時間 */
export function formatDebugLine(sinceShownMs: number, event: string, detail = ''): string {
  return `+${Math.round(sinceShownMs)} ${event}${detail ? ` ${detail}` : ''}`
}

export function appendDebugLine(log: string[], line: string): string[] {
  return [...log, line].slice(-DEBUG_LOG_MAX)
}
