import { fetchCatalog, keywordsForBatch, normalizeConfig } from './core.js'

export const name = 'bili-tech-radar'

const CHANNEL = '/bili-tech-radar'
const ERROR_RETRY_MS = 120_000
const MAX_RECENT = 48

function publicVideo(video) {
  return {
    bvid: video.bvid,
    title: video.title,
    author: video.author,
    authorUrl: video.authorUrl,
    cover: video.cover,
    url: video.url,
    durationSeconds: video.durationSeconds,
    views: video.views,
    likes: video.likes,
    favorites: video.favorites,
    danmaku: video.danmaku,
    publishedAt: video.publishedAt,
    category: video.category,
    tags: video.tags,
  }
}

function describeError(error) {
  if (error !== null && typeof error === 'object' && typeof error.code === 'string' && typeof error.message === 'string') {
    return { code: error.code.slice(0, 80), message: error.message.slice(0, 300) }
  }
  return { code: 'radar_failed', message: '科技雷达刚刚走神了，稍后会自动重试。' }
}

function rpcFailure(code, message) {
  return { ok: false, error: { code, message, details: {} } }
}

/**
 * Host half: keeps one catalogue and one push schedule per plugin activation,
 * exposes it only to the DSH owner over a Connection RPC channel.
 */
export function apply(ctx, rawConfig = {}) {
  const config = normalizeConfig(rawConfig)
  const intervalMs = config.intervalMinutes * 60_000
  const pushCount = config.videosPerPush
  const state = {
    batch: [],
    catalog: [],
    cursor: 0,
    rotation: 0,
    recent: [],
    paused: false,
    pauseRevision: 0,
    nextPushAt: null,
    lastPushAt: null,
    updatedAt: null,
    lastRefreshedAt: null,
    lastAttemptAt: null,
    error: null,
    loading: false,
  }

  let disposed = false
  let timer = null
  let activeAbort = null
  let tail = Promise.resolve()

  const snapshot = () => ({
    batch: state.batch.map(publicVideo),
    schedule: {
      intervalMinutes: config.intervalMinutes,
      intervalMs,
      videosPerPush: pushCount,
      nextPushAt: state.nextPushAt,
      paused: state.paused,
      lastPushAt: state.lastPushAt,
      updatedAt: state.updatedAt,
      lastRefreshedAt: state.lastRefreshedAt,
      lastAttemptAt: state.lastAttemptAt,
      poolCount: Math.max(0, state.catalog.length - state.cursor),
      recentCount: state.recent.length,
    },
    loading: state.loading,
    error: state.error,
  })

  function enqueue(task) {
    const run = tail.then(task, task)
    tail = run.catch(() => undefined)
    return run
  }

  function clearTimer() {
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
  }

  function scheduleTimer() {
    clearTimer()
    if (disposed || state.paused || state.nextPushAt === null) return
    const delay = Math.max(20, state.nextPushAt - Date.now())
    timer = setTimeout(() => {
      timer = null
      // Remember which pause generation armed this timer. A task queued behind a slow
      // manual fetch must not run after a pause→resume has already re-armed a new timer.
      const scheduledRevision = state.pauseRevision
      void enqueue(() => attemptAdvance('scheduled', false, scheduledRevision))
    }, Math.min(delay, 2_000_000_000))
    timer.unref?.()
  }

  function pickFromCatalog(excluded = null, ignoreRecent = false) {
    while (state.cursor < state.catalog.length) {
      const candidate = state.catalog[state.cursor++]
      if (!candidate) continue
      if (state.batch.some((video) => video.bvid === candidate.bvid)) continue
      if (!ignoreRecent && state.recent.includes(candidate.bvid)) continue
      if (excluded !== null && excluded.has(candidate.bvid)) continue
      return candidate
    }
    return null
  }

  async function loadCatalog() {
    if (disposed) return []
    const keywords = keywordsForBatch(config.keywords, config.batchSize, state.rotation)
    state.rotation += 1
    state.loading = true
    state.lastAttemptAt = Date.now()
    const controller = new AbortController()
    activeAbort = controller
    try {
      const candidates = await fetchCatalog({ ...config, keywords }, controller.signal)
      if (disposed) return []
      state.catalog = candidates
      state.cursor = 0
      state.lastRefreshedAt = Date.now()
      return candidates
    } finally {
      state.loading = false
      if (activeAbort === controller) activeAbort = null
    }
  }

  async function ensureBatch(forceReload) {
    const picked = []
    const taken = new Set()
    const takeMore = (ignoreRecent = false) => {
      while (picked.length < pushCount) {
        const candidate = pickFromCatalog(taken, ignoreRecent)
        if (candidate === null) break
        picked.push(candidate)
        taken.add(candidate.bvid)
      }
    }
    const keywordCount = new Set(config.keywords).size
    const batchWidth = Math.max(1, Math.min(config.batchSize, keywordCount))
    const freshLoadLimit = Math.min(3, Math.max(1, Math.ceil(keywordCount / batchWidth)))
    let freshLoads = 0

    if (forceReload) {
      freshLoads += 1
      try {
        await loadCatalog()
      } catch (error) {
        if (!(error && typeof error === 'object' && error.code === 'no_candidates')) throw error
      }
    }
    takeMore()

    // Rotate through more keyword batches until this push has all its videos.
    // A single batch may be too small or overlap too much recent history.
    while (!disposed && picked.length < pushCount && freshLoads < freshLoadLimit) {
      freshLoads += 1
      try {
        await loadCatalog()
      } catch (error) {
        if (error && typeof error === 'object' && error.code === 'no_candidates') continue
        throw error
      }
      takeMore()
    }

    // Last resort: recycle older history, locally first and without touching state.recent.
    // History is only updated after the whole batch commits, so a failed attempt cannot lose it.
    if (!disposed && picked.length < pushCount) {
      state.cursor = 0
      takeMore(true)
      let recycleLoads = 0
      while (!disposed && picked.length < pushCount && recycleLoads < 2) {
        recycleLoads += 1
        try {
          await loadCatalog()
        } catch (error) {
          if (error && typeof error === 'object' && error.code === 'no_candidates') continue
          throw error
        }
        takeMore(true)
      }
    }

    if (picked.length < pushCount) {
      throw Object.assign(
        new Error(`暂时只找到了 ${picked.length} 条符合条件的新视频，凑不够 ${pushCount} 条；稍后会自动再试。`),
        { code: 'not_enough_candidates' },
      )
    }
    return picked
  }

  async function attemptAdvance(reason, forceReload = false, expectedRevision = undefined) {
    if (disposed) return
    if (reason === 'scheduled') {
      if (state.paused) return
      if (expectedRevision !== undefined && expectedRevision !== state.pauseRevision) return
    }
    const pauseRevision = expectedRevision === undefined ? state.pauseRevision : expectedRevision
    const cancelOnPause = reason !== 'manual'

    try {
      const picked = await ensureBatch(forceReload)
      if (disposed) return

      // A pause, or a pause followed by an immediate resume, makes an automatic fetch stale.
      // Manual Next/Refresh is always allowed to finish, even while paused.
      if (cancelOnPause && (state.paused || state.pauseRevision !== pauseRevision)) {
        if (state.paused) state.nextPushAt = null
        return
      }

      const now = Date.now()
      const pickedIds = new Set(picked.map((video) => video.bvid))
      state.batch = picked
      state.recent = [
        ...picked.map((video) => video.bvid),
        ...state.recent.filter((id) => !pickedIds.has(id)),
      ].slice(0, MAX_RECENT)
      state.updatedAt = now
      state.lastPushAt = now
      state.nextPushAt = state.paused ? null : now + intervalMs
      state.error = null
    } catch (error) {
      if (cancelOnPause && (state.paused || state.pauseRevision !== pauseRevision)) {
        if (state.paused) state.nextPushAt = null
        return
      }
      state.error = describeError(error)
      if (reason === 'scheduled' || state.batch.length === 0) {
        state.nextPushAt = state.paused ? null : Date.now() + Math.min(intervalMs, ERROR_RETRY_MS)
      }
    } finally {
      if (!disposed) scheduleTimer()
    }
  }

  function setPaused(paused) {
    if (state.paused === paused) return
    state.paused = paused
    state.pauseRevision += 1
    if (paused) {
      clearTimer()
      state.nextPushAt = null
      return
    }
    state.error = null
    if (state.batch.length === 0) {
      state.nextPushAt = null
      return
    }
    state.nextPushAt = Date.now() + intervalMs
    scheduleTimer()
  }

  async function handleRpc(method, payload, signal, peer) {
    if (peer.principal.kind !== 'owner') {
      return rpcFailure('bili-radar/forbidden', '只有 DSH 的所有者可以使用科技雷达。')
    }
    signal.throwIfAborted()

    if (method === 'sync') {
      await tail
      return { ok: true, value: snapshot() }
    }
    if (method === 'next') {
      const run = enqueue(() => attemptAdvance('manual'))
      await run
      return { ok: true, value: snapshot() }
    }
    if (method === 'refresh') {
      const run = enqueue(() => attemptAdvance('manual', true))
      await run
      return { ok: true, value: snapshot() }
    }
    if (method === 'setPaused') {
      const paused = typeof payload === 'boolean' ? payload : payload?.paused
      if (typeof paused !== 'boolean') return rpcFailure('bili-radar/bad-request', 'setPaused 需要一个布尔值。')
      // Apply Pause synchronously, before any in-flight fetch can resume and commit a card.
      // Resume with no card still needs one fetch, which is awaited so the reply is current.
      const wasPaused = state.paused
      setPaused(paused)
      if (!paused && wasPaused && state.batch.length === 0) {
        await enqueue(() => attemptAdvance('resume'))
      }
      return { ok: true, value: snapshot() }
    }
    return rpcFailure('bili-radar/unknown-method', `未知的操作：${String(method).slice(0, 60)}`)
  }

  ctx.effect(() => () => {
    disposed = true
    clearTimer()
    activeAbort?.abort()
  }, 'bili-tech-radar: timer and in-flight fetch')

  ctx.inject(['connection', 'webServer'], (scope) => {
    scope.connection.rpc.handle(CHANNEL, async (method, payload, signal, peer) => {
      try {
        return await handleRpc(method, payload, signal, peer)
      } catch (error) {
        if (signal.aborted) throw error
        return rpcFailure('bili-radar/failed', describeError(error).message)
      }
    })
  })

  // Load the first pool immediately; the Client's first `sync` waits on this queue.
  void enqueue(() => attemptAdvance('startup'))
}
