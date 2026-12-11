/**
 * 「請作答」提示的時機:題目一顯示就開始收音,
 * 但倒數圈和提示文字要等麥克風真的在收音後才出現,
 * 免得畫面叫玩家開口時,第一個音還收不到。
 */

/** 題目至少亮相這麼久才顯示提示(毫秒) */
export const MIN_SHOW_MS = { classic: 700, rush: 250 } as const

/** 引擎一直沒回報開始收音時,最多等這麼久就照常顯示提示 */
export const MIC_WAIT_MAX_MS = 1500

/**
 * @param elapsedMs 題目顯示至今經過的時間
 * @param micLive 辨識引擎是否已回報開始收音
 */
export function cueReady(
  mode: keyof typeof MIN_SHOW_MS,
  elapsedMs: number,
  micLive: boolean,
): boolean {
  if (elapsedMs < MIN_SHOW_MS[mode]) return false
  return micLive || elapsedMs >= MIC_WAIT_MAX_MS
}
