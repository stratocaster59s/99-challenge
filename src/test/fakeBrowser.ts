import { afterEach, beforeEach } from 'vitest'

/** 測試用的最小瀏覽器儲存環境:document.cookie 與 localStorage */
export function useFakeBrowserStorage() {
  const jar = new Map<string, string>()
  const local = new Map<string, string>()
  const g = globalThis as Record<string, unknown>

  beforeEach(() => {
    jar.clear()
    local.clear()
    g.document = {
      get cookie() {
        return [...jar].map(([k, v]) => `${k}=${v}`).join('; ')
      },
      set cookie(assignment: string) {
        const pair = assignment.split(';')[0]
        const eq = pair.indexOf('=')
        jar.set(pair.slice(0, eq).trim(), pair.slice(eq + 1).trim())
      },
    }
    g.localStorage = {
      getItem: (k: string) => local.get(k) ?? null,
      setItem: (k: string, v: string) => void local.set(k, v),
      removeItem: (k: string) => void local.delete(k),
    }
  })

  afterEach(() => {
    delete g.document
    delete g.localStorage
  })

  return { jar, local }
}
