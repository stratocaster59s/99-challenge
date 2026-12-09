/**
 * 介面與語音辨識的語言。選擇存在 cookie;
 * 沒選過時依瀏覽器語言決定(中文系用中文,其餘用英文)。
 */
import { getCookie, setCookie } from '../storage/cookies'

export const LANGS = ['zh', 'en'] as const
export type Lang = (typeof LANGS)[number]

const COOKIE_NAME = '99-lang'

export function resolveLang(stored: string | null, browserLang: string | undefined): Lang {
  const saved = LANGS.find((l) => l === stored)
  if (saved) return saved
  return !browserLang || browserLang.toLowerCase().startsWith('zh') ? 'zh' : 'en'
}

export function loadLang(): Lang {
  return resolveLang(getCookie(COOKIE_NAME), globalThis.navigator?.language)
}

export function saveLang(lang: Lang): void {
  setCookie(COOKIE_NAME, lang)
}
