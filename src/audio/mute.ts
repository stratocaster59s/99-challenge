/** 音效開關的設定,存在 cookie,下次開啟沿用 */
import { getCookie, setCookie } from '../storage/cookies'

const COOKIE_NAME = '99-muted'

export function loadMuted(): boolean {
  return getCookie(COOKIE_NAME) === '1'
}

export function saveMuted(muted: boolean): void {
  setCookie(COOKIE_NAME, muted ? '1' : '0')
}
