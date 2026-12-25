/**
 * Network, normalisation, filtering and ranking for the Bilibili tech radar.
 * Kept free of Cordis/DSH imports so it can be exercised with plain Node.
 */

export const RADAR_KEYWORDS = Object.freeze([
  '开源项目',
  'GitHub项目',
  '极客DIY',
  '自制硬件',
  '手搓科技',
  '创客DIY',
  '机器人DIY',
  '树莓派项目',
  'ESP32项目',
  '3D打印DIY',
  '智能家居DIY',
  'AI开源项目',
  '硬件改造',
  '软件项目',
  '独立开发项目',
  '数码DIY',
  '嵌入式项目',
  '自制机器人',
])

export const RADAR_DEFAULTS = Object.freeze({
  intervalMinutes: 30,
  minViews: 1000,
  maxAgeDays: 180,
  minDurationSeconds: 60,
  maxDurationSeconds: 2400,
  batchSize: 4,
  videosPerPush: 3,
})

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const SPI_URL = 'https://api.bilibili.com/x/frontend/finger/spi'
const SEARCH_URL = 'https://api.bilibili.com/x/web-interface/search/type'
const RANKING_URL = 'https://api.bilibili.com/x/web-interface/ranking/v2?rid=188&type=all'
const REQUEST_TIMEOUT_MS = 15000

const HARD_BLOCK = /(全套|全\s*\d+\s*集|系统课|训练营|训练班|招生|速成|零基础|考研|保研|押题|考试|真题|学习路线|找工作|求职|面试|简历|副业|兼职|变现|赚钱|商机|信息差|加微信|加我|免费领取|资料包|包邮|包中通|到手价|白菜价|清仓|秒发|低价出|秒杀|优惠券|折扣|商务合作|广告|带货|陪跑|加盟|招商|招聘|该文件历史|特价单|免费单|代做|接单)/i
const COURSE_WORD = /(教程|课程|期末|入门|培训|学会|精讲|笔记)/i
const LOW_SIGNAL_ENTERTAINMENT = /(鬼畜|宅舞|舞蹈|翻唱|短剧|小说|搞笑|萌宠|综艺|游戏实况|电影解说|影视解说|明星八卦)/i
const STRONG_PROJECT = /(开源|自制|手搓|DIY|diy|打造|改造|搭建|制作|从零|复刻|魔改|修复|拆解|做了一个|做了一台|写了一个|开发了|独立开发|自制|自建|组装|造了一|造了个)/g
const PROJECT_CONTEXT = /(开源|项目|GitHub|github|极客|创客|机器人|硬件|软件|编程|代码|开发|嵌入式|单片机|树莓派|ESP32|Arduino|STM32|3D打印|数控|CNC|机械|电路|电子|外设|键盘|NAS|软路由|无人机|智能家居|智能硬件|AI|大模型|算法|芯片|装机|电脑|工作站|服务器|模型|工具|应用|作品|装置|实验|科技)/i
const REVIEW_WORD = /(测评|评测|开箱|体验|盘点|清单|十大|推荐|横评|对比)/i
const BUILD_VERY_STRONG = /(自制|手搓|DIY|diy|复刻|打造|造了一|造了个|做了一台|做了一个|拆解|魔改|自建)/i
const OFF_TOPIC_CATEGORY = /(动物|赛车|三农|音乐|舞蹈|鬼畜|游戏|影视|娱乐|美食|时尚|体育|综艺|搞笑|情感|萌宠|汽车|纪录片|亲子|母婴|美妆|校园学习)/i
const SUSPICIOUS_CATEGORY = /(财经商业|日常|家居房产|科学科普)/i
const CONCRETE_TECH_SIGNAL = /(开源|GitHub|github|代码|编程|软件|硬件|AI|大模型|算法|芯片|电脑|Windows|Linux|Rust|Python|开发|自制|手搓|DIY|diy|复刻|打造|造了一|造了个|做了一个|嵌入|机器人|ESP32|树莓派|Arduino|GPU|CNC|电子|电路|调试|音响|NAS|服务器)/i

/** A typed error whose code can cross the plugin RPC boundary. */
export class RadarError extends Error {
  constructor(code, message, cause) {
    super(message, cause === undefined ? undefined : { cause })
    this.name = 'RadarError'
    this.code = code
  }
}

/** Clamp a numeric option, falling back to a default when it is missing or invalid. */
export function numberOption(value, fallback, min, max, integer = true) {
  const number = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(number)) return fallback
  const clamped = Math.min(max, Math.max(min, number))
  return integer ? Math.round(clamped) : clamped
}

/** Normalise an arbitrary plugin config into the shape the radar uses. */
export function normalizeConfig(input) {
  const source = input !== null && typeof input === 'object' ? input : {}
  const configured = Array.isArray(source.keywords)
    ? source.keywords.map((word) => String(word).trim()).filter((word) => word.length > 0 && word.length <= 40)
    : []
  const keywords = [...new Set(configured.length > 0 ? configured : RADAR_KEYWORDS)].slice(0, 40)

  return {
    intervalMinutes: numberOption(source.intervalMinutes, RADAR_DEFAULTS.intervalMinutes, 1, 24 * 60),
    minViews: numberOption(source.minViews, RADAR_DEFAULTS.minViews, 0, 1_000_000_000),
    maxAgeDays: numberOption(source.maxAgeDays, RADAR_DEFAULTS.maxAgeDays, 1, 3650),
    minDurationSeconds: numberOption(source.minDurationSeconds, RADAR_DEFAULTS.minDurationSeconds, 0, 24 * 3600),
    maxDurationSeconds: numberOption(source.maxDurationSeconds, RADAR_DEFAULTS.maxDurationSeconds, 10, 24 * 3600),
    batchSize: numberOption(source.batchSize, RADAR_DEFAULTS.batchSize, 1, 6),
    videosPerPush: numberOption(source.videosPerPush, RADAR_DEFAULTS.videosPerPush, 1, 6),
    keywords,
  }
}

/** Turn Bilibili's formatted "12:34" / "1:02:03" duration into seconds. */
export function parseDuration(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return Math.max(0, Math.round(value))
  const text = String(value ?? '').trim()
  if (text.length === 0) return 0
  const parts = text.split(':').map((part) => Number(part))
  if (parts.some((part) => !Number.isFinite(part) || part < 0)) return 0
  if (parts.length === 1) return Math.round(parts[0])
  if (parts.length === 2) return Math.round(parts[0] * 60 + parts[1])
  if (parts.length === 3) return Math.round(parts[0] * 3600 + parts[1] * 60 + parts[2])
  return 0
}

function decodeEntities(text) {
  return text
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#(\d+);/g, (_, digits) => String.fromCodePoint(Number(digits)))
}

/** Strip Bilibili's search-result highlighting and decode entities. */
export function cleanTitle(value) {
  return decodeEntities(String(value ?? '').replace(/<[^>]*>/g, ''))
    .replace(/\s+/g, ' ')
    .trim()
}

function safeNumber(value) {
  const number = typeof value === 'number' ? value : Number(String(value ?? '').replace(/,/g, ''))
  return Number.isFinite(number) ? Math.max(0, number) : 0
}

function safeCoverUrl(value) {
  let text = String(value ?? '').trim()
  if (text.startsWith('//')) text = `https:${text}`
  else if (text.startsWith('http://')) text = `https:${text.slice(7)}`
  if (!text.startsWith('https://')) return ''
  try {
    const url = new URL(text)
    if (url.protocol !== 'https:') return ''
    const host = url.hostname.toLowerCase()
    if (!(host === 'hdslb.com' || host.endsWith('.hdslb.com') || host === 'biliimg.com' || host.endsWith('.biliimg.com'))) {
      return ''
    }
    return url.href
  } catch {
    return ''
  }
}

function cleanTags(value, limit = 8) {
  if (Array.isArray(value)) {
    return value
      .filter((tag) => typeof tag === 'string')
      .map((tag) => cleanTitle(tag).slice(0, 24))
      .filter(Boolean)
      .slice(0, limit)
  }
  return cleanTitle(value)
    .split(',')
    .map((tag) => tag.trim().slice(0, 24))
    .filter(Boolean)
    .slice(0, limit)
}

/** Convert one search/ranking record into the small object the widget consumes. */
export function normalizeVideo(raw, context = {}) {
  if (raw === null || typeof raw !== 'object') return null
  const bvid = String(raw.bvid ?? '').trim()
  if (!/^BV[0-9A-Za-z]{10}$/.test(bvid)) return null
  const title = cleanTitle(raw.title).slice(0, 160)
  if (title.length < 4) return null
  const durationSeconds = parseDuration(raw.duration)
  const owner = raw.owner !== null && typeof raw.owner === 'object' ? raw.owner : null
  const stat = raw.stat !== null && typeof raw.stat === 'object' ? raw.stat : null
  const publishedAt = safeNumber(raw.pubdate ?? raw.senddate ?? 0)
  return {
    bvid,
    title,
    author: cleanTitle(raw.author ?? owner?.name ?? '').slice(0, 60),
    authorUrl: Number.isFinite(Number(raw.mid ?? owner?.mid))
      ? `https://space.bilibili.com/${Number(raw.mid ?? owner?.mid)}`
      : '',
    cover: safeCoverUrl(raw.pic ?? raw.cover),
    url: `https://www.bilibili.com/video/${bvid}/`,
    durationSeconds,
    views: safeNumber(raw.play ?? stat?.view),
    likes: safeNumber(raw.like ?? stat?.like),
    favorites: safeNumber(raw.favorites ?? stat?.favorite),
    danmaku: safeNumber(raw.video_review ?? raw.danmaku ?? stat?.danmaku),
    publishedAt,
    category: cleanTitle(raw.typename ?? raw.tname ?? '').slice(0, 30),
    tags: cleanTags(raw.tag ?? raw.tags),
    keyword: cleanTitle(context.keyword ?? '').slice(0, 30),
    searchRank: safeNumber(context.rank ?? 0),
  }
}

/** Why a candidate is rejected, or null when it passes the quality gate. */
export function rejectionReason(video, config, nowSeconds = Date.now() / 1000) {
  if (!video || !video.bvid) return 'invalid'
  if (!(video.publishedAt > 0)) return 'undated'
  const ageDays = (nowSeconds - video.publishedAt) / 86400
  if (ageDays > config.maxAgeDays) return 'too_old'
  if (ageDays < -2) return 'future_dated'
  if (video.views < config.minViews) return 'too_few_views'
  if (video.durationSeconds < config.minDurationSeconds) return 'too_short'
  if (video.durationSeconds > config.maxDurationSeconds) return 'too_long'
  if (HARD_BLOCK.test(video.title)) return 'promotion_or_course'
  if (LOW_SIGNAL_ENTERTAINMENT.test(video.title)) return 'off_topic'
  if (OFF_TOPIC_CATEGORY.test(video.category) && !BUILD_VERY_STRONG.test(video.title)) return 'off_topic_category'
  if (SUSPICIOUS_CATEGORY.test(video.category) && !CONCRETE_TECH_SIGNAL.test(video.title)) return 'low_signal_category'
  if (COURSE_WORD.test(video.title) && !new RegExp(STRONG_PROJECT.source, 'i').test(video.title)) return 'course_like'
  if (!PROJECT_CONTEXT.test(video.title) && !PROJECT_CONTEXT.test(video.category) && !video.tags.some((tag) => PROJECT_CONTEXT.test(tag))) {
    return 'off_topic'
  }
  return null
}

/** A deterministic relevance score; higher is a better radar pick. */
export function scoreVideo(video, config, nowSeconds = Date.now() / 1000) {
  const ageDays = Math.max(0, (nowSeconds - video.publishedAt) / 86400)
  const matches = video.title.match(STRONG_PROJECT) ?? []
  let score = Math.min(14, matches.length * 3)
  if (matches.length > 0) score += 7
  if (/(硬核|从零|复刻|自制|手搓|魔改|独立开发|开源项目|开源工具)/i.test(video.title)) score += 4
  score += Math.log10(video.views + 1) * 2.1
  score += Math.log10(video.likes + 1) * 1.4
  score += Math.log10(video.favorites + 1) * 1.0
  score += Math.max(0, 4 * (1 - ageDays / Math.max(1, config.maxAgeDays)))
  if (ageDays <= 14) score += 1.5
  if (REVIEW_WORD.test(video.title) && matches.length === 0) score -= 1.4
  score += Math.max(0, 20 - video.searchRank) * 0.12
  return score
}

/** Filter, deduplicate and rank raw records from all sources. */
export function selectCandidates(videos, config, nowSeconds = Date.now() / 1000) {
  const best = new Map()
  for (const raw of videos) {
    const normalized = normalizeVideo(raw.video, { keyword: raw.keyword, rank: raw.rank })
    if (!normalized || rejectionReason(normalized, config, nowSeconds) !== null) continue
    normalized.score = scoreVideo(normalized, config, nowSeconds)
    const previous = best.get(normalized.bvid)
    if (!previous || normalized.score > previous.score) best.set(normalized.bvid, normalized)
  }
  return [...best.values()].sort((a, b) => b.score - a.score)
}

function isAbort(error, signal) {
  return signal?.aborted === true || error?.name === 'AbortError'
}

async function requestJson(url, options, signal) {
  const timeout = AbortSignal.timeout(REQUEST_TIMEOUT_MS)
  const combined = signal ? AbortSignal.any([signal, timeout]) : timeout
  let response
  try {
    response = await fetch(url, { ...options, signal: combined })
  } catch (error) {
    if (isAbort(error, signal)) throw error
    if (timeout.aborted) throw new RadarError('source_timeout', 'B 站响应超时，稍后再试。', error)
    throw new RadarError('source_unreachable', '暂时连不上 B 站，请检查网络后重试。', error)
  }
  if (!response.ok) {
    throw new RadarError('source_http', `B 站返回了 HTTP ${response.status}。`)
  }
  let data
  try {
    data = await response.json()
  } catch (error) {
    throw new RadarError('source_bad_response', 'B 站返回了无法解析的数据。', error)
  }
  if (data === null || typeof data !== 'object') {
    throw new RadarError('source_bad_response', 'B 站返回了空数据。')
  }
  if (data.code !== 0) {
    const code = Number.isFinite(Number(data.code)) ? Number(data.code) : -1
    const risk = code === -352 || code === -412 || code === -799
    throw new RadarError(risk ? 'source_rate_limited' : 'source_api', `B 站接口返回错误（${code}）。`)
  }
  return data.data
}

async function acquireCookie(signal) {
  const data = await requestJson(SPI_URL, {
    headers: {
      'user-agent': USER_AGENT,
      'referer': 'https://www.bilibili.com/',
      'accept': 'application/json, text/plain, */*',
    },
  }, signal)
  const candidates = [data?.b_3, data?.b_4].map((part) => String(part ?? '')).filter(Boolean)
  const names = ['buvid3', 'buvid4']
  const pairs = []
  for (let i = 0; i < candidates.length; i++) {
    if (!/^[\x21-\x7e]+$/.test(candidates[i])) continue
    pairs.push(`${names[i]}=${candidates[i]}`)
  }
  if (!pairs.some((pair) => pair.startsWith('buvid3='))) {
    throw new RadarError('source_cookie', '未能取得 B 站访客标识，稍后再试。')
  }
  return pairs.join('; ')
}

async function searchKeyword(keyword, cookie, signal) {
  const url = new URL(SEARCH_URL)
  url.searchParams.set('search_type', 'video')
  url.searchParams.set('keyword', keyword)
  url.searchParams.set('page', '1')
  url.searchParams.set('order', 'totalrank')
  const data = await requestJson(url, {
    headers: {
      'user-agent': USER_AGENT,
      'referer': `https://search.bilibili.com/all?keyword=${encodeURIComponent(keyword)}`,
      'origin': 'https://search.bilibili.com',
      'accept': 'application/json, text/plain, */*',
      'accept-language': 'zh-CN,zh;q=0.9,en;q=0.7',
      'cookie': cookie,
    },
  }, signal)
  const result = Array.isArray(data?.result) ? data.result : []
  return result
    .filter((item) => item !== null && typeof item === 'object' && item.type === 'video')
    .map((item, index) => ({ video: item, keyword, rank: index }))
}

async function ranking(cookie, signal) {
  const data = await requestJson(RANKING_URL, {
    headers: {
      'user-agent': USER_AGENT,
      'referer': 'https://www.bilibili.com/v/popular/rank/all',
      'accept': 'application/json, text/plain, */*',
      'accept-language': 'zh-CN,zh;q=0.9,en;q=0.7',
      'cookie': cookie,
    },
  }, signal)
  const list = Array.isArray(data?.list) ? data.list : []
  return list.map((item, index) => ({ video: item, keyword: '科技排行', rank: index }))
}

/**
 * Fetch one fresh candidate pool from Bilibili: rotating project-focused keyword searches
 * plus the technology ranking as a fallback/supplement.
 */
export async function fetchCatalog(options, signal) {
  const keywords = Array.isArray(options?.keywords) && options.keywords.length > 0
    ? options.keywords
    : RADAR_KEYWORDS
  const config = normalizeConfig(options)
  const cookie = await acquireCookie(signal)

  const results = await Promise.allSettled([
    ...keywords.map((keyword) => searchKeyword(keyword, cookie, signal)),
    ranking(cookie, signal),
  ])
  if (signal?.aborted) throw signal.reason ?? new DOMException('Aborted', 'AbortError')

  let raw = []
  const errors = []
  for (const result of results) {
    if (result.status === 'fulfilled') raw = raw.concat(result.value)
    else errors.push(result.reason)
  }
  const hadSearchSuccess = results.slice(0, keywords.length).some((result) => result.status === 'fulfilled')
  const hadAnySuccess = results.some((result) => result.status === 'fulfilled')
  if (!hadAnySuccess) {
    const first = errors.find((error) => error instanceof RadarError) ?? errors[0]
    throw first instanceof Error ? first : new RadarError('source_unreachable', '暂时连不上 B 站，请检查网络后重试。')
  }
  if (!hadSearchSuccess) {
    // Ranking can still provide a small pool when every search request is refused.
    const ranked = results[keywords.length]
    if (ranked?.status === 'fulfilled') raw = ranked.value
  }

  const candidates = selectCandidates(raw, config)
  if (candidates.length === 0) {
    throw new RadarError('no_candidates', '这批关键词下暂时没有符合条件的视频，稍后会自动再试。')
  }
  return candidates
}

/** Pick the keywords for one refresh, rotating through the configured list. */
export function keywordsForBatch(keywords, batchSize, rotation = 0) {
  const list = [...new Set(keywords.filter(Boolean))]
  if (list.length === 0) return []
  const count = Math.min(Math.max(1, batchSize), list.length)
  const start = ((rotation * count) % list.length + list.length) % list.length
  return Array.from({ length: count }, (_, index) => list[(start + index) % list.length])
}
