/**
 * 辨識引擎結束後的接續策略。
 * 引擎因靜音自行結束時立刻續聽;啟動失敗(權限、裝置、網路等)則隔一段時間再試,
 * 連續失敗太多次就放棄,由畫面請玩家處理。
 */

/** 連續失敗這麼多次就不再自動重試 */
export const MAX_START_FAILURES = 3

const RETRY_BASE_MS = 400

export type RecoveryStep = { kind: 'restart'; delayMs: number } | { kind: 'giveUp' }

/**
 * @param error 引擎回報的錯誤代碼(SpeechRecognitionErrorEvent.error);正常結束時為 undefined
 * @param failures 包含這一次在內,連續失敗的次數
 */
export function recoveryStep(error: string | undefined, failures: number): RecoveryStep {
  if (!isFailure(error)) return { kind: 'restart', delayMs: 0 }
  if (failures >= MAX_START_FAILURES) return { kind: 'giveUp' }
  return { kind: 'restart', delayMs: RETRY_BASE_MS * failures }
}

/** 這次結束算不算失敗(沒聽到聲音只是玩家還沒開口) */
export function isFailure(error: string | undefined): boolean {
  return error !== undefined && error !== 'no-speech'
}
