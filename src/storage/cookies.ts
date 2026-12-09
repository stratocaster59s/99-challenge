/**
 * 瀏覽器 cookie 的讀寫。遊戲的設定與紀錄都存在這裡,
 * 路徑限定在本站的部署子路徑下。
 */

const MAX_AGE_SECONDS = 400 * 24 * 60 * 60 // 瀏覽器允許的效期上限約 400 天,每次寫入都會重新起算

/** 從 cookie 字串(document.cookie 的格式)取出指定名稱的值 */
export function readCookie(name: string, cookieString: string): string | null {
  for (const part of cookieString.split(';')) {
    const eq = part.indexOf('=')
    if (eq === -1 || part.slice(0, eq).trim() !== name) continue
    try {
      return decodeURIComponent(part.slice(eq + 1).trim())
    } catch {
      return null
    }
  }
  return null
}

/** 組出可指定給 document.cookie 的字串 */
export function buildCookie(name: string, value: string): string {
  return [
    `${name}=${encodeURIComponent(value)}`,
    `max-age=${MAX_AGE_SECONDS}`,
    `path=${import.meta.env.BASE_URL}`,
    'samesite=lax',
  ].join('; ')
}

export function getCookie(name: string): string | null {
  try {
    return readCookie(name, document.cookie)
  } catch {
    return null
  }
}

export function setCookie(name: string, value: string): void {
  try {
    document.cookie = buildCookie(name, value)
  } catch {
    /* 寫不進去就算了,不影響遊戲 */
  }
}
