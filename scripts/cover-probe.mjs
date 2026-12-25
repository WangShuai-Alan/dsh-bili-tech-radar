import { fetchCatalog, normalizeConfig } from '../core.js'

const candidates = await fetchCatalog({ ...normalizeConfig({}), keywords: ['极客DIY'] })
const video = candidates[0]
console.log(video.title)
console.log(video.cover)
for (const method of ['HEAD', 'GET']) {
  const response = await fetch(video.cover, {
    method,
    headers: {
      'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36',
      'accept': 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
    },
  })
  console.log(method, response.status, response.headers.get('content-type'), response.headers.get('content-length'), response.headers.get('access-control-allow-origin'), response.headers.get('cache-control'))
}
