import { apply } from '../index.js'

const realFetch = globalThis.fetch
const nowSeconds = Math.floor(Date.now() / 1000)
const makeVideo = (suffix, views, rank) => ({
  type: 'video',
  bvid: `BV1${suffix.repeat(9)}`,
  title: `<em>自制</em>开源机器人项目 ${rank}`,
  author: `UP ${rank}`,
  mid: rank,
  pic: '//i0.hdslb.com/fake.jpg',
  duration: '5:00',
  pubdate: nowSeconds - 3600 * (rank + 1),
  play: views,
  like: Math.round(views / 20),
  favorites: Math.round(views / 40),
  tag: 'DIY,开源,机器人',
  typename: '极客DIY',
})
const fakeVideos = [
  makeVideo('a', 600000, 1),
  makeVideo('b', 500000, 2),
  makeVideo('c', 400000, 3),
  makeVideo('d', 300000, 4),
  makeVideo('e', 200000, 5),
  makeVideo('f', 100000, 6),
]
let fetchCount = 0
let activeVideos = fakeVideos.slice(0, 5)

globalThis.fetch = async (url) => {
  const target = String(url)
  fetchCount += 1
  let body
  if (target.includes('/x/frontend/finger/spi')) {
    body = { code: 0, data: { b_3: 'fake-buvid3', b_4: 'fake-buvid4' } }
  } else if (target.includes('/x/web-interface/search/type')) {
    body = { code: 0, data: { result: activeVideos } }
  } else if (target.includes('/x/web-interface/ranking/v2')) {
    body = { code: 0, data: { list: [] } }
  } else {
    throw new Error('unexpected URL in deterministic test: ' + target)
  }
  return new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } })
}

let handler = null
const cleanups = []
const ctx = {
  effect(fn) {
    const dispose = fn()
    if (typeof dispose === 'function') cleanups.push(dispose)
    return dispose
  },
  inject(_deps, callback) {
    callback({
      effect: ctx.effect,
      connection: { rpc: { handle(_channel, fn) { handler = fn; return async () => {} } } },
    })
  },
}

try {
  apply(ctx, {
    intervalMinutes: 30,
    keywords: ['开源项目'],
    batchSize: 1,
    minViews: 1000,
    maxAgeDays: 180,
    minDurationSeconds: 60,
    maxDurationSeconds: 2400,
    videosPerPush: 3,
  })
  const owner = { principal: { kind: 'owner' } }
  const signal = new AbortController().signal
  const invoke = async (method) => {
    const reply = await handler(method, null, signal, owner)
    if (!reply.ok) throw new Error(reply.error.message)
    return reply.value
  }

  const first = await invoke('sync')
  const idsOf = (batch) => batch.map((video) => video.bvid)
  console.log('first:', first.batch.map((video) => video.title), 'pool', first.schedule.poolCount)
  if (JSON.stringify(idsOf(first.batch)) !== JSON.stringify(idsOf(fakeVideos.slice(0, 3)))) throw new Error('expected the top three videos first')

  const second = await invoke('next')
  console.log('short pool next:', second.batch.length, 'videos | error', second.error?.code ?? 'none', '| recent', second.schedule.recentCount)
  if (second.error?.code !== 'not_enough_candidates') throw new Error('expected not_enough_candidates while only 2 fresh videos exist')
  if (JSON.stringify(idsOf(second.batch)) !== JSON.stringify(idsOf(fakeVideos.slice(0, 3)))) throw new Error('a failed short push replaced the current batch')
  if (second.schedule.recentCount !== 3) throw new Error('a failed short push destroyed recent history')

  activeVideos = fakeVideos
  const third = await invoke('next')
  console.log('second:', third.batch.map((video) => video.title), 'pool', third.schedule.poolCount, '| error', third.error?.code ?? 'none')
  if (third.error) throw new Error('Next failed after a sixth candidate appeared: ' + third.error.code)
  if (JSON.stringify(idsOf(third.batch)) !== JSON.stringify(idsOf(fakeVideos.slice(3, 6)))) throw new Error('expected the next three candidates after the pool grew')
  if (third.schedule.recentCount !== 6) throw new Error('expected six videos in recent history after the second successful push')

  const fourth = await invoke('next')
  console.log('third:', fourth.batch.map((video) => video.title), 'pool', fourth.schedule.poolCount, 'error', fourth.error?.code ?? 'none', '| recent', fourth.schedule.recentCount)
  if (fourth.error) throw new Error('recycling the same fresh batch reported an error: ' + fourth.error.code)
  if (JSON.stringify(idsOf(fourth.batch)) !== JSON.stringify(idsOf(fakeVideos.slice(0, 3)))) throw new Error('recycling did not return three usable earlier candidates')
  if (fourth.schedule.recentCount !== 6) throw new Error('recycling unexpectedly truncated recent history')
  console.log('fetch batches requested:', fetchCount > 0 ? 'ok' : 'none')
  console.log('short pool reported an error without partial delivery; recycling then returned three videos without losing history')
} finally {
  globalThis.fetch = realFetch
  for (const cleanup of cleanups) await cleanup()
}
