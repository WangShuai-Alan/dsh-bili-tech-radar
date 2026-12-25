import { apply } from '../index.js'

const realSetTimeout = globalThis.setTimeout
const realClearTimeout = globalThis.clearTimeout
const realFetch = globalThis.fetch
let blockNextBatch = false
let releaseBlockedBatch = () => {}
let notifyBlockedBatch = () => {}
let blockedBatchPromise = Promise.resolve()
let blockedBatch = Promise.resolve()
// Keep enough latency in the test to pause while a scheduled fetch is genuinely in flight.
globalThis.fetch = async (...args) => {
  const target = String(args[0])
  if (blockNextBatch && (target.includes('/x/web-interface/search/type') || target.includes('/x/web-interface/ranking/v2'))) {
    blockNextBatch = false
    notifyBlockedBatch()
    await blockedBatchPromise
  }
  await new Promise((resolve) => realSetTimeout(resolve, 80))
  return realFetch(...args)
}
const scheduled = new Map()
let timerSerial = 0
globalThis.setTimeout = (fn, delay, ...args) => {
  if (Number(delay) >= 50000) {
    const id = { fakeTimer: ++timerSerial }
    scheduled.set(id, fn)
    return id
  }
  return realSetTimeout(fn, delay, ...args)
}
globalThis.clearTimeout = (id) => {
  if (id && id.fakeTimer) {
    scheduled.delete(id)
    return
  }
  realClearTimeout(id)
}

let handler = null
const ctx = {
  effect(fn) { const dispose = fn(); return dispose },
  inject(_deps, callback) {
    callback({
      effect: ctx.effect,
      connection: { rpc: { handle(_channel, fn) { handler = fn; return async () => {} } } },
    })
  },
}

const ids = (snapshot) => snapshot.batch.map((video) => video.bvid).join(',')
const titles = (snapshot) => snapshot.batch.map((video) => video.title).join(' / ')

try {
  apply(ctx, { intervalMinutes: 30, batchSize: 2, keywords: ['极客DIY', '开源项目'], videosPerPush: 3 })
  const owner = { principal: { kind: 'owner' } }
  const signal = new AbortController().signal
  const sync = () => handler('sync', null, signal, owner)
  const first = await sync()
  const firstIds = ids(first.value)
  console.log('initial push:', first.value.batch.length, 'videos |', titles(first.value))
  console.log('long timers scheduled:', scheduled.size)
  if (first.value.batch.length !== 3) throw new Error('initial push did not contain 3 videos')
  if (scheduled.size < 1) throw new Error('scheduler did not arm a timer')

  const [timerId, callback] = scheduled.entries().next().value
  scheduled.delete(timerId)
  callback()
  const second = await sync()
  console.log('after timer:', second.value.batch.length, 'videos |', titles(second.value))
  console.log('batch changed:', ids(second.value) !== firstIds)
  console.log('timer re-armed:', scheduled.size > 0)
  console.log('next push scheduled in:', ((second.value.schedule.nextPushAt - Date.now()) / 60000).toFixed(2), 'min')
  if (second.value.batch.length !== 3) throw new Error('scheduled push did not contain 3 videos')
  if (ids(second.value) === firstIds) throw new Error('timer did not advance the batch')
  if (scheduled.size < 1) throw new Error('timer was not re-armed')

  // Pause while the next scheduled fetch is in flight: the in-flight result must be discarded.
  for (let index = 0; index < 40; index++) {
    const current = await sync()
    if (current.value.schedule.poolCount < 3) break
    const picked = await handler('next', null, signal, owner)
    if (!picked.ok) throw new Error('manual Next failed while exhausting the pool')
  }
  const exhausted = await sync()
  if (exhausted.value.schedule.poolCount >= 3) throw new Error('could not leave fewer than 3 candidates for the race test')
  console.log('before race pool count:', exhausted.value.schedule.poolCount)
  const heldBatch = ids(exhausted.value)
  if (scheduled.size < 1) throw new Error('no timer armed after the pool was reduced')
  const [raceTimerId, raceCallback] = scheduled.entries().next().value
  scheduled.delete(raceTimerId)
  raceCallback()
  await new Promise((resolve) => realSetTimeout(resolve, 10))
  const pausedReply = await handler('setPaused', { paused: true }, signal, owner)
  if (!pausedReply.ok || pausedReply.value.schedule.paused !== true) throw new Error('pause was not applied')
  const afterPause = await sync()
  console.log('after in-flight pause:', titles(afterPause.value))
  console.log('in-flight batch discarded:', ids(afterPause.value) === heldBatch)
  console.log('nextPushAt cleared:', afterPause.value.schedule.nextPushAt === null)
  if (ids(afterPause.value) !== heldBatch) throw new Error('a scheduled fetch replaced the batch after pause')
  if (afterPause.value.schedule.nextPushAt !== null) throw new Error('pause kept a next push time')

  const resumed = await handler('setPaused', { paused: false }, signal, owner)
  console.log('resumed without immediate push:', resumed.value.schedule.paused === false && ids(resumed.value) === heldBatch)
  console.log('resume re-armed timer:', scheduled.size > 0)
  if (resumed.value.schedule.paused !== false || ids(resumed.value) !== heldBatch) throw new Error('resume changed the batch or stayed paused')
  if (scheduled.size < 1) throw new Error('resume did not arm a new timer')

  // A scheduled task queued behind a slow manual refresh must not fire after pause→resume.
  const beforeQueuedRace = ids((await sync()).value)
  blockedBatchPromise = new Promise((resolve) => { releaseBlockedBatch = resolve })
  blockedBatch = new Promise((resolve) => { notifyBlockedBatch = resolve })
  blockNextBatch = true
  const refreshPromise = handler('refresh', null, signal, owner)
  await blockedBatch
  const [staleTimerId, staleCallback] = scheduled.entries().next().value
  scheduled.delete(staleTimerId)
  staleCallback()
  const pausedDuringRefresh = await handler('setPaused', { paused: true }, signal, owner)
  const resumedDuringRefresh = await handler('setPaused', { paused: false }, signal, owner)
  console.log('pause→resume during blocked refresh:', pausedDuringRefresh.value.schedule.paused === true && resumedDuringRefresh.value.schedule.paused === false)
  console.log('new timer armed while old task is queued:', scheduled.size > 0)
  releaseBlockedBatch()
  const refreshed = await refreshPromise
  if (!refreshed.ok) throw new Error('manual refresh failed')
  const afterQueuedRace = await sync()
  console.log('manual refresh delivered:', refreshed.value.batch.length, 'videos |', titles(refreshed.value))
  console.log('queued scheduled task discarded:', ids(afterQueuedRace.value) === ids(refreshed.value))
  console.log('refresh changed the batch:', ids(refreshed.value) !== beforeQueuedRace)
  console.log('next push stayed in the future:', ((afterQueuedRace.value.schedule.nextPushAt - Date.now()) / 60000).toFixed(2), 'min')
  if (refreshed.value.batch.length !== 3) throw new Error('manual refresh did not return 3 videos')
  if (ids(refreshed.value) === beforeQueuedRace) throw new Error('manual refresh did not change the batch')
  if (ids(afterQueuedRace.value) !== ids(refreshed.value)) throw new Error('a stale queued scheduled task replaced the refreshed batch')
  if (typeof afterQueuedRace.value.schedule.nextPushAt !== 'number' || afterQueuedRace.value.schedule.nextPushAt < Date.now() + 25 * 60_000) {
    throw new Error('next push was not kept at the newly scheduled interval')
  }
} finally {
  globalThis.fetch = realFetch
  globalThis.setTimeout = realSetTimeout
  globalThis.clearTimeout = realClearTimeout
}
