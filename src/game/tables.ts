/**
 * 練習範圍:玩家勾選的被乘數(勾 2 表示出 2×1 到 2×9)。
 * 設定存在 cookie,下次開啟沿用。
 */
import { getCookie, setCookie } from '../storage/cookies'

export const ALL_TABLES = [1, 2, 3, 4, 5, 6, 7, 8, 9]

const COOKIE_NAME = '99-tables'

/** cookie 值是勾選數字串起來的字串(例:「279」);沒有或無效時視為全選 */
export function parseTables(raw: string | null): number[] {
  if (!raw || !/^[1-9]+$/.test(raw)) return [...ALL_TABLES]
  return ALL_TABLES.filter((n) => raw.includes(String(n)))
}

/** 切換某個數字的勾選狀態;最後一個不能取消 */
export function toggleTable(tables: number[], n: number): number[] {
  if (!tables.includes(n)) return ALL_TABLES.filter((t) => t === n || tables.includes(t))
  if (tables.length === 1) return tables
  return tables.filter((t) => t !== n)
}

export function loadTables(): number[] {
  return parseTables(getCookie(COOKIE_NAME))
}

export function saveTables(tables: number[]): void {
  setCookie(COOKIE_NAME, tables.join(''))
}
