/**
 * Simple in-memory rate limiter.
 * Resets on server restart. For production, use Redis or similar.
 */
const requests = new Map<string, number[]>()
const WINDOW_MS = 60 * 1000 // 1 minute
const MAX_REQUESTS = 30 // per minute per IP

function getClientIp(req: Request): string {
  const forwarded = req.headers.get('x-forwarded-for')
  const realIp = req.headers.get('x-real-ip')
  if (forwarded) return forwarded.split(',')[0].trim()
  if (realIp) return realIp
  return 'unknown'
}

export function checkRateLimit(req: Request): { allowed: boolean; retryAfter?: number } {
  const ip = getClientIp(req)
  const now = Date.now()
  const windowStart = now - WINDOW_MS

  let timestamps = requests.get(ip) ?? []
  timestamps = timestamps.filter((t) => t > windowStart)

  if (timestamps.length >= MAX_REQUESTS) {
    const oldestInWindow = timestamps[0]
    const retryAfter = oldestInWindow + WINDOW_MS - now
    return { allowed: false, retryAfter: Math.ceil(retryAfter / 1000) }
  }

  timestamps.push(now)
  requests.set(ip, timestamps)
  return { allowed: true }
}
