import { useCallback, useEffect, useRef, useState } from 'react'
import { buildDeck, type Question } from './game/questions'
import { getTheme, getTimeLimit, CORRECT_PER_LEVEL, MAX_LIVES } from './game/levels'
import { ANSWER_PARSERS } from './game/answerParsers'
import { matchDecision, SETTLE_MS } from './game/verdictTiming'
import { cueReady, MIN_SHOW_MS } from './game/listenCue'
import { appendDebugLine, formatDebugLine, playOptions } from './game/playOptions'
import { FEEDBACK_MS } from './game/feedbackTiming'
import { useSpeech, speechSupported } from './speech/useSpeech'
import { isFailure, recoveryStep } from './speech/recovery'
import LevelBackground from './components/LevelBackground'
import { initAudio, playCorrect, playWrong, playLevelUp, setMuted as setSfxMuted } from './audio/sfx'
import { loadMuted, saveMuted } from './audio/mute'
import { loadBoard, recordScore, fmtDate, type Board } from './game/leaderboard'
import { ALL_TABLES, loadTables, saveTables, toggleTable } from './game/tables'
import { LANGS, loadLang, saveLang, type Lang } from './i18n/lang'
import { STRINGS } from './i18n/strings'

type Phase = 'idle' | 'show' | 'listen' | 'feedback' | 'levelup' | 'gameover'
type Mode = 'classic' | 'rush'

const RUSH_MS = 60_000
const RUSH_DECK_LEVEL = 3 // 極限模式不分等級,一開始就考到 9
const RUSH_DECK_KEY = -1
const OPTIONS = playOptions(typeof window === 'undefined' ? '' : window.location.search)

interface Verdict {
  ok: boolean
  heard: string
}

export default function App() {
  const [phase, setPhase] = useState<Phase>('idle')
  const [mode, setMode] = useState<Mode>('classic')
  const [level, setLevel] = useState(1)
  const [score, setScore] = useState(0)
  const [streak, setStreak] = useState(0) // 經典模式:本關已答對題數
  const [lives, setLives] = useState(MAX_LIVES)
  const [question, setQuestion] = useState<Question | null>(null)
  const [transcript, setTranscript] = useState('')
  const [remaining, setRemaining] = useState(0)
  const [limitMs, setLimitMs] = useState(1)
  const [rushRemaining, setRushRemaining] = useState(RUSH_MS)
  const [verdict, setVerdict] = useState<Verdict | null>(null)
  const [confirmHome, setConfirmHome] = useState(false)
  const [micBlocked, setMicBlocked] = useState(false) // 麥克風啟動不了,遊戲暫停中
  const [debugLog, setDebugLog] = useState<string[]>([])
  const [micError, setMicError] = useState('') // 引擎回報的錯誤代碼,供排查
  const [board, setBoard] = useState<Board>(() => loadBoard())
  const [lastRank, setLastRank] = useState<number | null>(null)
  const [showBoard, setShowBoard] = useState(false)
  const [tables, setTables] = useState<number[]>(() => loadTables())
  const [lang, setLang] = useState<Lang>(() => loadLang())
  const [muted, setMuted] = useState(() => loadMuted())
  const t = STRINGS[lang]

  const judgedRef = useRef(true)
  const listeningRef = useRef(false)
  const micLiveRef = useRef(false) // 本題的辨識引擎是否已開始收音
  const startFailuresRef = useRef(0) // 辨識連續啟動失敗的次數
  const retryRef = useRef<number>(0)
  const shownAtRef = useRef(0) // 這一題顯示的時間,診斷紀錄以它為基準
  const tickRef = useRef<number>(0)
  const settleRef = useRef<number>(0)
  const heldTextRef = useRef<string | null>(null) // 正在等它說完的那段文字
  const deadlineRef = useRef(0)
  const rushDeadlineRef = useRef(0)
  const pausedRushRemainRef = useRef(0)
  const transcriptRef = useRef('')
  const altsRef = useRef<string[]>([]) // 整段語音的所有候選讀法
  const baseRef = useRef('') // 引擎靜音重啟時,保留之前聽到的內容
  const questionRef = useRef<Question | null>(null)
  const levelRef = useRef(1)
  levelRef.current = level
  const modeRef = useRef<Mode>('classic')
  const scoreRef = useRef(0)
  scoreRef.current = score
  const abortRef = useRef<() => void>(() => {})
  const deckRef = useRef<Question[]>([])
  const deckLevelRef = useRef(0)
  const tablesRef = useRef(tables)
  const langRef = useRef(lang)

  const supported = speechSupported()

  const judge = useCallback((ok: boolean, heard: string) => {
    if (judgedRef.current) return
    judgedRef.current = true
    listeningRef.current = false
    window.clearInterval(tickRef.current)
    window.clearTimeout(settleRef.current)
    window.clearTimeout(retryRef.current)
    abortRef.current()
    setVerdict({ ok, heard })
    if (ok) playCorrect(modeRef.current)
    else playWrong()
    if (ok) {
      setScore((s) => s + 1)
      if (modeRef.current === 'classic') setStreak((s) => s + 1)
    } else if (modeRef.current === 'classic') {
      setLives((l) => l - 1)
    }
    setPhase('feedback')
  }, [])

  /** 暫停:停止收音與計時,由 confirmHome 的彈窗接手 */
  const pauseGame = useCallback(() => {
    if (modeRef.current === 'rush') {
      pausedRushRemainRef.current = Math.max(0, rushDeadlineRef.current - Date.now())
    }
    judgedRef.current = true
    listeningRef.current = false
    window.clearInterval(tickRef.current)
    window.clearTimeout(settleRef.current)
    window.clearTimeout(retryRef.current)
    heldTextRef.current = null
    abortRef.current()
    setConfirmHome(true)
  }, [])

  const { start, stop, abort } = useSpeech({
    lang: t.speechLang,
    onResult: (texts, isFinal) => {
      if (judgedRef.current) return
      const full = texts.map((t) => baseRef.current + t)
      transcriptRef.current = full[0]
      altsRef.current = full
      setTranscript(full[0])
      const q = questionRef.current
      if (!q) return
      // 任一候選解讀出正解就過,不必等倒數;
      // 解讀不出正解時不判錯——時間內可以重講一次
      const decision = matchDecision(langRef.current, full, q.answer, isFinal)
      if (decision === 'hold') {
        // 文字沒變就讓原本的等待繼續走,變了才重新起算
        if (heldTextRef.current === full[0]) return
        heldTextRef.current = full[0]
        window.clearTimeout(settleRef.current)
        settleRef.current = window.setTimeout(() => judge(true, transcriptRef.current), SETTLE_MS)
        return
      }
      heldTextRef.current = null
      window.clearTimeout(settleRef.current)
      if (decision === 'confirm') judge(true, full[0])
    },
    onDebug: OPTIONS.debug
      ? (event, detail) =>
          setDebugLog((log) =>
            appendDebugLine(log, formatDebugLine(performance.now() - shownAtRef.current, event, detail)),
          )
      : undefined,
    onAudioStart: () => {
      micLiveRef.current = true
      startFailuresRef.current = 0
    },
    onEnd: (error) => {
      if (judgedRef.current || !listeningRef.current) return
      if (isFailure(error)) startFailuresRef.current += 1
      const step = recoveryStep(error, startFailuresRef.current)
      if (step.kind === 'giveUp') {
        pauseGame()
        setMicError(error ?? '')
        setMicBlocked(true)
        return
      }
      // 時間還沒到就重啟續聽,保留已聽到的內容
      baseRef.current = transcriptRef.current ? transcriptRef.current + ' ' : ''
      window.clearTimeout(retryRef.current)
      retryRef.current = window.setTimeout(() => {
        if (!judgedRef.current && listeningRef.current) start()
      }, step.delayMs)
    },
  })
  abortRef.current = abort

  /** 目前聽到的內容是不是正解(不管這句話說完了沒) */
  const heardCorrect = useCallback(() => {
    const q = questionRef.current
    return !!q && matchDecision(langRef.current, altsRef.current, q.answer, true) === 'confirm'
  }, [])

  const nextQuestion = useCallback(() => {
    // 牌堆發完(或換了等級/模式)才重洗,一輪內保證不重複
    const deckKey = modeRef.current === 'rush' ? RUSH_DECK_KEY : levelRef.current
    if (deckLevelRef.current !== deckKey || deckRef.current.length === 0) {
      deckRef.current =
        modeRef.current === 'rush'
          ? // 極限模式不出個位數和 10 的答案,單音節太難辨識
            buildDeck(RUSH_DECK_LEVEL, { tables: tablesRef.current, minAnswer: 11 })
          : buildDeck(levelRef.current, { tables: tablesRef.current })
      deckLevelRef.current = deckKey
    }
    // 下一張和上一題答案相同(例如 7×8 緊接 8×7)就先移到堆底
    const prev = questionRef.current
    let guard = deckRef.current.length
    while (prev && deckRef.current.length > 1 && guard-- > 0) {
      if (deckRef.current[0].answer !== prev.answer) break
      deckRef.current.push(deckRef.current.shift()!)
    }
    const q = deckRef.current.shift()!
    questionRef.current = q
    setQuestion(q)
    transcriptRef.current = ''
    altsRef.current = []
    baseRef.current = ''
    heldTextRef.current = null
    setTranscript('')
    setVerdict(null)
    judgedRef.current = true // 辨識啟動後才可判定
    shownAtRef.current = performance.now()
    if (OPTIONS.debug) setDebugLog((log) => appendDebugLine(log, `── ${q.a}×${q.b} ──`))
    setPhase('show')
  }, [])

  const startGame = useCallback(
    (m: Mode) => {
      initAudio() // 使用者手勢中解鎖音訊
      setMode(m)
      modeRef.current = m
      setLevel(1)
      levelRef.current = 1
      setScore(0)
      setStreak(0)
      setLives(MAX_LIVES)
      questionRef.current = null
      deckLevelRef.current = 0 // 強制重洗牌堆
      if (m === 'rush') {
        rushDeadlineRef.current = Date.now() + RUSH_MS
        setRushRemaining(RUSH_MS)
      }
      nextQuestion()
    },
    [nextQuestion],
  )

  const changeLang = useCallback((next: Lang) => {
    langRef.current = next
    setLang(next)
    saveLang(next)
  }, [])

  useEffect(() => {
    setSfxMuted(muted)
  }, [muted])

  const toggleMuted = useCallback(() => {
    setMuted((m) => {
      saveMuted(!m)
      return !m
    })
  }, [])

  useEffect(() => {
    document.documentElement.lang = t.htmlLang
    document.title = t.title
  }, [t])

  const changeTables = useCallback((next: number[]) => {
    tablesRef.current = next
    setTables(next)
    saveTables(next)
  }, [])

  // ── Home 鍵:警示彈窗 + 暫停 ──


  const requestHome = useCallback(() => {
    setMicBlocked(false)
    pauseGame()
  }, [pauseGame])

  const resumeGame = useCallback(() => {
    if (modeRef.current === 'rush') {
      rushDeadlineRef.current = Date.now() + pausedRushRemainRef.current
    }
    startFailuresRef.current = 0
    setConfirmHome(false) // 各 phase 的 effect 會自己重新啟動
  }, [])

  const goHome = useCallback(() => {
    setConfirmHome(false)
    setPhase('idle')
  }, [])

  // 題目亮相片刻後進入 listen 開始收音。
  // 提早收音(?early=1):題目一顯示就收音,等麥克風真的在收音了才進入 listen 顯示作答提示
  useEffect(() => {
    if (phase !== 'show' || confirmHome) return
    if (!OPTIONS.earlyListen) {
      const t = window.setTimeout(() => setPhase('listen'), MIN_SHOW_MS[mode])
      return () => window.clearTimeout(t)
    }
    judgedRef.current = false
    listeningRef.current = true
    micLiveRef.current = false
    start()
    const shownAt = Date.now()
    const iv = window.setInterval(() => {
      if (cueReady(mode, Date.now() - shownAt, micLiveRef.current)) setPhase('listen')
    }, 50)
    return () => window.clearInterval(iv)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, confirmHome])

  // 聽答:辨識還沒在跑就啟動;經典模式加上單題倒數
  useEffect(() => {
    if (phase !== 'listen' || confirmHome) return
    judgedRef.current = false
    if (!listeningRef.current) {
      listeningRef.current = true
      start()
    }
    if (mode === 'classic') {
      const limit = getTimeLimit(levelRef.current) * 1000
      setLimitMs(limit)
      setRemaining(limit)
      deadlineRef.current = Date.now() + limit
      tickRef.current = window.setInterval(() => {
        const r = deadlineRef.current - Date.now()
        setRemaining(Math.max(0, r))
        if (r <= 0) judge(heardCorrect(), transcriptRef.current)
      }, 50)
      return () => window.clearInterval(tickRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, confirmHome])

  // 極限模式:60 秒全域倒數,跨題持續走
  useEffect(() => {
    if (mode !== 'rush' || confirmHome) return
    if (phase !== 'show' && phase !== 'listen' && phase !== 'feedback') return
    const iv = window.setInterval(() => {
      const r = rushDeadlineRef.current - Date.now()
      setRushRemaining(Math.max(0, r))
      if (r <= 0) {
        judgedRef.current = true
        listeningRef.current = false
        window.clearInterval(tickRef.current)
        abortRef.current()
        if (scoreRef.current > 0) {
          const { board: nb, rank } = recordScore('rush', scoreRef.current, levelRef.current)
          setBoard(nb)
          setLastRank(rank)
        } else {
          setLastRank(null)
        }
        setPhase('gameover')
      }
    }, 100)
    return () => window.clearInterval(iv)
  }, [mode, phase, confirmHome])

  // 極限模式:每答對 6 題,背景晉升一個境界
  useEffect(() => {
    if (mode !== 'rush' || phase === 'idle') return
    setLevel(1 + Math.floor(score / 6))
  }, [mode, phase, score])

  // 對錯回饋後,決定下一步
  useEffect(() => {
    if (phase !== 'feedback' || confirmHome) return
    const delay = FEEDBACK_MS[mode][verdict?.ok ? 'correct' : 'wrong']
    const t = window.setTimeout(() => {
      if (mode === 'rush') {
        nextQuestion() // 答對馬上換下一題;時間到由全域倒數負責收場
        return
      }
      if (lives <= 0) {
        if (score > 0) {
          const { board: nb, rank } = recordScore('classic', score, levelRef.current)
          setBoard(nb)
          setLastRank(rank)
        } else {
          setLastRank(null)
        }
        setPhase('gameover')
      } else if (streak >= CORRECT_PER_LEVEL) {
        setLevel((l) => l + 1)
        setStreak(0)
        setPhase('levelup')
      } else {
        nextQuestion()
      }
    }, delay)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, confirmHome])

  // 升級轉場(經典模式)
  useEffect(() => {
    if (phase !== 'levelup' || confirmHome) return
    playLevelUp()
    const t = window.setTimeout(nextQuestion, 2000)
    return () => window.clearTimeout(t)
  }, [phase, confirmHome, nextQuestion])

  /** 經典:作答完畢|極限:跳過此題 */
  const submitNow = useCallback(() => {
    if (phase !== 'listen' || judgedRef.current) return
    listeningRef.current = false
    stop()
    const grace = modeRef.current === 'rush' ? 300 : 700
    window.setTimeout(() => {
      if (!judgedRef.current) judge(heardCorrect(), transcriptRef.current)
    }, grace)
  }, [phase, stop, judge, heardCorrect])

  const theme = getTheme(level)
  const themeName = t.themeNames[level - 1] ?? t.realm(level)
  const heardNumber = verdict?.heard ? ANSWER_PARSERS[lang].interpret(verdict.heard) : null
  const inGame = phase === 'show' || phase === 'listen' || phase === 'feedback' || phase === 'levelup'
  const ringProgress =
    mode === 'rush' ? rushRemaining / RUSH_MS : limitMs > 0 ? remaining / limitMs : 0
  const ringLabel =
    mode === 'rush' ? String(Math.ceil(rushRemaining / 1000)) : (remaining / 1000).toFixed(1)

  if (!supported) {
    return (
      <div className="app" style={{ color: '#444' }}>
        <LevelBackground level={1} />
        <div className="card">
          <h1 className="title">{t.title}</h1>
          <p>{t.unsupported}</p>
          <p>{t.unsupportedHint}</p>
        </div>
      </div>
    )
  }

  return (
    <div className="app" style={{ color: theme.text }}>
      <LevelBackground level={level} />

      <button
        className="mute-btn"
        onClick={toggleMuted}
        aria-pressed={muted}
        aria-label={muted ? t.unmuteAria : t.muteAria}
      >
        {muted ? '🔇' : '🔊'}
      </button>

      {inGame && (
        <header className="hud">
          <div className="hud-item">
            <button className="home-btn" onClick={requestHome} aria-label={t.homeAria}>
              ⌂
            </button>
            Lv.{level}
            <span className="hud-sub">{themeName}</span>
          </div>
          {mode === 'classic' ? (
            <div className="hud-item dots">
              {Array.from({ length: CORRECT_PER_LEVEL }, (_, i) => (
                <span key={i} className={`dot ${i < streak ? 'on' : ''}`} />
              ))}
            </div>
          ) : (
            <div className="hud-item rush-timer">⏱ {Math.ceil(rushRemaining / 1000)}s</div>
          )}
          {mode === 'classic' ? (
            <div className="hud-item hearts">
              {'♥'.repeat(lives)}
              <span className="heart-off">{'♥'.repeat(Math.max(0, MAX_LIVES - lives))}</span>
            </div>
          ) : (
            <div className="hud-item">{t.score(score)}</div>
          )}
        </header>
      )}

      {phase === 'idle' && (
        <div className="card enter">
          <div className="lang-switch" role="group">
            {LANGS.map((l) => (
              <button key={l} aria-pressed={l === lang} onClick={() => changeLang(l)}>
                {STRINGS[l].langName}
              </button>
            ))}
          </div>
          <h1 className="title">{t.title}</h1>
          <p className="subtitle">{t.subtitle}</p>
          <div className="mode-list">
            <button className="primary" onClick={() => startGame('classic')}>
              {t.classic}
            </button>
            <p className="mode-desc">
              {t.classicDesc}
              {board.classic[0] && <> ・ {t.best(board.classic[0].score)}</>}
            </p>
            <button className="primary rush-btn" onClick={() => startGame('rush')}>
              {t.rush}
            </button>
            <p className="mode-desc">
              {t.rushDesc}
              {board.rush[0] && <> ・ {t.best(board.rush[0].score)}</>}
            </p>
          </div>
          <fieldset className="tables">
            <legend>{t.tablesLegend}</legend>
            <div className="table-list">
              {ALL_TABLES.map((n) => (
                <label key={n} className="table-chip">
                  <input
                    type="checkbox"
                    checked={tables.includes(n)}
                    onChange={() => changeTables(toggleTable(tables, n))}
                  />
                  <span>{n}</span>
                </label>
              ))}
            </div>
            <p className="mode-desc">
              {tables.length === ALL_TABLES.length ? t.tablesAll : t.tablesSome(tables)}
            </p>
          </fieldset>
          <button className="ghost" onClick={() => setShowBoard(true)}>
            🏆 {t.leaderboard}
          </button>
          <p className="hint">{t.micHint}</p>
        </div>
      )}

      {(phase === 'show' || phase === 'listen' || phase === 'feedback') && question && (
        <div className="card enter" key={`${question.a}x${question.b}-${score}-${lives}`}>
          <div className="question">
            {question.a} × {question.b}
          </div>

          {phase === 'listen' && (
            <>
              <div className="ring-wrap">
                <svg viewBox="0 0 120 120" className="ring">
                  <circle cx="60" cy="60" r="52" className="ring-track" />
                  <circle
                    cx="60"
                    cy="60"
                    r="52"
                    className="ring-fill"
                    style={{
                      strokeDasharray: 2 * Math.PI * 52,
                      strokeDashoffset: 2 * Math.PI * 52 * (1 - ringProgress),
                    }}
                  />
                </svg>
                <div className="ring-num">{ringLabel}</div>
              </div>
              <div className="transcript">{transcript || t.sayAnswer}</div>
              <button className="primary" onClick={submitNow}>
                {mode === 'rush' ? t.skip : t.done}
              </button>
            </>
          )}

          {phase === 'show' && <div className="transcript">{transcript || t.ready}</div>}

          {phase === 'feedback' && verdict && (
            <div className={`verdict ${verdict.ok ? 'ok' : 'no'}`}>
              <div className="verdict-mark">{verdict.ok ? '◯' : '✕'}</div>
              {verdict.heard ? (
                <div className="verdict-heard">
                  {t.heard(verdict.heard.trim())}
                  {!verdict.ok && heardNumber !== null && t.interpretedAs(heardNumber)}
                </div>
              ) : (
                <div className="verdict-heard">{t.heardNothing}</div>
              )}
              {!verdict.ok && (
                <div className="verdict-answer">
                  {t.correctAnswer(question.a, question.b, question.answer)}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {phase === 'levelup' && (
        <div className="card enter levelup">
          <div className="levelup-badge">▲</div>
          <h2>{t.levelUp(level)}</h2>
          <p className="subtitle">
            {themeName} ・ {t.perQuestion(getTimeLimit(level))}
          </p>
        </div>
      )}

      {phase === 'gameover' && (
        <div className="card enter">
          <h1 className="title">{mode === 'rush' ? t.timeUp : t.journeyEnd}</h1>
          <p className="gameover-stat">
            {mode === 'rush' ? t.rushResult(score) : t.classicResult(level, score)}
          </p>
          {lastRank === 1 && <p className="best">{t.newRecord}</p>}
          {lastRank !== null && lastRank > 1 && <p className="best">{t.rank(lastRank)}</p>}
          {board[mode].length > 0 && (
            <ol className="board-list small">
              {board[mode].slice(0, 5).map((e, i) => (
                <li key={e.date + i} className={lastRank === i + 1 ? 'me' : ''}>
                  <span className="board-rank">{i + 1}</span>
                  <span>{t.score(e.score)}</span>
                  <span className="board-date">{fmtDate(e.date)}</span>
                </li>
              ))}
            </ol>
          )}
          <button className="primary" onClick={() => startGame(mode)}>
            {t.playAgain}
          </button>
          <button className="ghost" onClick={goHome}>
            {t.home}
          </button>
        </div>
      )}

      {showBoard && (
        <div className="overlay" onClick={() => setShowBoard(false)}>
          <div className="card board enter" onClick={(e) => e.stopPropagation()}>
            <h2 className="confirm-title">🏆 {t.leaderboard}</h2>
            <div className="board-cols">
              {(['classic', 'rush'] as const).map((m) => (
                <div key={m} className="board-col">
                  <h3>{m === 'classic' ? t.boardClassic : t.boardRush}</h3>
                  {board[m].length === 0 ? (
                    <p className="board-empty">{t.noRecords}</p>
                  ) : (
                    <ol className="board-list">
                      {board[m].map((e, i) => (
                        <li key={e.date + i}>
                          <span className="board-rank">{i + 1}</span>
                          <span>{t.score(e.score)}</span>
                          <span className="board-date">{fmtDate(e.date)}</span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              ))}
            </div>
            <button className="ghost" onClick={() => setShowBoard(false)}>
              {t.close}
            </button>
          </div>
        </div>
      )}

      {OPTIONS.debug && <pre className="debug-log">{debugLog.join('\n')}</pre>}

      {confirmHome && (
        <div className="overlay">
          <div className="card confirm enter">
            <p className="confirm-title">{micBlocked ? t.micBlockedTitle : t.confirmHomeTitle}</p>
            <p className="subtitle">{micBlocked ? t.micBlockedDesc : t.confirmHomeDesc}</p>
            {micBlocked && micError && <p className="hint">{t.errorCode(micError)}</p>}
            <div className="confirm-row">
              <button className="ghost" onClick={resumeGame}>
                {micBlocked ? t.retryMic : t.resume}
              </button>
              <button className="primary" onClick={goHome}>
                {t.backHome}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
