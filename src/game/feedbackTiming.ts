/**
 * 對錯回饋畫面停留多久才出下一題(毫秒)。
 * 下一題一顯示就開始收音,所以回饋音效必須在這段時間內播完。
 */
export const FEEDBACK_MS = {
  classic: { correct: 950, wrong: 1600 },
  rush: { correct: 350, wrong: 900 },
} as const
