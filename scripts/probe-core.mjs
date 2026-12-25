import { fetchCatalog, keywordsForBatch, normalizeConfig } from '../core.js'

const config = normalizeConfig({ keywords: undefined })
const keywords = keywordsForBatch(config.keywords, config.batchSize, 0)
const startedAt = Date.now()
try {
  const candidates = await fetchCatalog({ ...config, keywords })
  console.log(`keywords: ${keywords.join(' / ')}`)
  console.log(`elapsed: ${((Date.now() - startedAt) / 1000).toFixed(1)}s, candidates: ${candidates.length}`)
  candidates.slice(0, 18).forEach((video, index) => {
    const ageDays = Math.max(0, Math.round((Date.now() / 1000 - video.publishedAt) / 86400))
    console.log(`${String(index + 1).padStart(2)}. [${video.score.toFixed(1)}] ${video.bvid} | ${ageDays}d | ${video.views}v | ${video.durationSeconds}s | ${video.title} | ${video.author}`)
    console.log(`    kw=${video.keyword} | category=${video.category} | cover=${video.cover ? 'yes' : 'no'} | https=${video.url.startsWith('https://')}`)
  })
} catch (error) {
  console.error('FAILED', error.code, error.message)
  if (error.cause) console.error('cause:', error.cause.message)
  process.exitCode = 1
}
