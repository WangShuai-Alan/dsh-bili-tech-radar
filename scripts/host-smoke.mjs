import { apply } from '../index.js'

let handler = null
const effects = []
const ctx = {
  effect(fn, label) {
    const dispose = fn()
    effects.push({ label, dispose })
    return dispose
  },
  inject(_deps, callback) {
    callback({
      effect: ctx.effect,
      connection: {
        rpc: {
          handle(channel, fn) {
            if (channel !== '/bili-tech-radar') throw new Error('unexpected channel ' + channel)
            handler = fn
            return async () => {}
          },
        },
      },
    })
  },
}

const config = {
  intervalMinutes: 30,
  batchSize: 2,
  keywords: ['极客DIY', '开源项目'],
  minViews: 1000,
  maxAgeDays: 180,
  minDurationSeconds: 60,
  maxDurationSeconds: 2400,
  videosPerPush: 3,
}
apply(ctx, config)
if (!handler) throw new Error('RPC handler was not registered')

const owner = { principal: { kind: 'owner' } }
const invoke = (method, payload) => handler(method, payload ?? null, new AbortController().signal, owner)

const forbidden = await handler('sync', null, new AbortController().signal, { principal: { kind: 'guest' } })
console.log('non-owner:', forbidden.ok, forbidden.error?.code)

let result = await invoke('sync')
if (!result.ok) throw new Error(result.error.message)
const ids = (reply) => reply.value.batch.map((video) => video.bvid).join(',')
const titles = (reply) => reply.value.batch.map((video) => video.title).join(' / ')
if (result.value.batch.length !== 3) throw new Error('expected a first batch of 3 videos')
console.log('first batch:', titles(result))
console.log('pool:', result.value.schedule.poolCount, 'of', result.value.schedule.recentCount, 'recent; interval', result.value.schedule.intervalMinutes)
console.log('nextPushAt in minutes:', ((result.value.schedule.nextPushAt - Date.now()) / 60000).toFixed(2))
const firstIds = ids(result)

result = await invoke('next')
if (result.value.batch.length !== 3) throw new Error('Next did not return 3 videos')
console.log('next batch:', titles(result))
console.log('next changed every video:', result.value.batch.every((video) => !firstIds.split(',').includes(video.bvid)))

result = await invoke('setPaused', { paused: true })
console.log('paused:', result.value.schedule.paused, 'nextPushAt:', result.value.schedule.nextPushAt)
result = await invoke('next')
if (result.value.batch.length !== 3) throw new Error('paused Next did not return 3 videos')
console.log('next while paused:', result.value.schedule.paused, ids(result))

result = await invoke('setPaused', { paused: false })
console.log('resumed:', result.value.schedule.paused, 'nextPushAt in minutes:', ((result.value.schedule.nextPushAt - Date.now()) / 60000).toFixed(2))

result = await invoke('refresh')
if (!result.ok) throw new Error(result.error.message)
if (result.value.batch.length !== 3) throw new Error('Refresh did not return 3 videos')
console.log('refresh batch:', titles(result), '| error:', result.value.error?.code ?? 'none', '| loading:', result.value.loading)

result = await invoke('setPaused', { paused: false })
console.log('pause state stable:', result.value.schedule.paused === false)

for (const item of effects) await item.dispose?.()
console.log('disposed cleanly')
