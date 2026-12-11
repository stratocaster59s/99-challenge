/**
 * 用 Web Audio 即時合成音效,不需要任何音檔。
 * AudioContext 必須在使用者手勢(按「開始挑戰」)後建立才能出聲。
 */

let ctx: AudioContext | null = null
let muted = false

/** 靜音時所有音效都不發聲 */
export function setMuted(value: boolean) {
  muted = value
}

export function isMuted(): boolean {
  return muted
}

function ensure(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const AC = window.AudioContext || (window as any).webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** 在使用者點擊時呼叫一次,解鎖音訊 */
export function initAudio() {
  ensure()
}

export interface Note {
  freq: number
  /** 起音時間(秒,相對於音效開始) */
  at: number
  /** 長度(秒) */
  dur: number
  type: OscillatorType
  peak: number
}

/** 整段音效從開始到最後一個音結束的長度(毫秒) */
export function soundLengthMs(notes: Note[]): number {
  return Math.round(Math.max(...notes.map((n) => n.at + n.dur)) * 1000)
}

function play(notes: Note[]) {
  if (muted) return
  const c = ensure()
  if (!c) return
  const t = c.currentTime
  for (const n of notes) {
    const at = t + n.at
    const osc = c.createOscillator()
    const g = c.createGain()
    osc.type = n.type
    osc.frequency.setValueAtTime(n.freq, at)
    g.gain.setValueAtTime(0, at)
    g.gain.linearRampToValueAtTime(n.peak, at + 0.012)
    g.gain.exponentialRampToValueAtTime(0.0001, at + n.dur)
    osc.connect(g)
    g.connect(c.destination)
    osc.start(at)
    osc.stop(at + n.dur + 0.05)
  }
}

/** 答對:清亮的大三和弦鈴聲 + 高八度泛音;極限模式換題快,用短促版本 */
export const CORRECT_NOTES: Record<'classic' | 'rush', Note[]> = {
  classic: [
    { freq: 523.25, at: 0, dur: 0.5, type: 'triangle', peak: 0.22 }, // C5
    { freq: 659.25, at: 0.07, dur: 0.5, type: 'triangle', peak: 0.2 }, // E5
    { freq: 783.99, at: 0.14, dur: 0.7, type: 'triangle', peak: 0.18 }, // G5
    { freq: 1567.98, at: 0.14, dur: 0.8, type: 'sine', peak: 0.07 }, // G6 泛音
  ],
  rush: [
    { freq: 523.25, at: 0, dur: 0.2, type: 'triangle', peak: 0.22 }, // C5
    { freq: 659.25, at: 0.04, dur: 0.22, type: 'triangle', peak: 0.2 }, // E5
    { freq: 783.99, at: 0.08, dur: 0.25, type: 'triangle', peak: 0.18 }, // G5
    { freq: 1567.98, at: 0.08, dur: 0.25, type: 'sine', peak: 0.07 }, // G6 泛音
  ],
}

/** 答錯:低音半音下行,悶悶的 */
export const WRONG_NOTES: Note[] = [
  { freq: 196.0, at: 0, dur: 0.3, type: 'sawtooth', peak: 0.1 }, // G3
  { freq: 185.0, at: 0.13, dur: 0.45, type: 'sawtooth', peak: 0.1 }, // F#3
]

export function playCorrect(mode: 'classic' | 'rush') {
  play(CORRECT_NOTES[mode])
}

export function playWrong() {
  play(WRONG_NOTES)
}

/** 升級:上行琶音 + 頂端閃光 */
export function playLevelUp() {
  const seq = [392.0, 523.25, 659.25, 783.99, 1046.5] // G4 C5 E5 G5 C6
  play([
    ...seq.map((freq, i): Note => ({ freq, at: i * 0.09, dur: 0.55, type: 'triangle', peak: 0.16 })),
    { freq: 2093.0, at: 0.45, dur: 1.1, type: 'sine', peak: 0.05 },
  ])
}
