import type { ParsedGoalContext } from '@/types/seo'
import type { RankedSeedKeyword } from '@/types/seo'

const REAL_PHRASE_BONUS = ['best', 'top', 'guide', 'near me', 'price', 'packages', 'how to', 'vs', 'alternative']

export function scoreSeedKeywords(
  keywords: string[],
  ctx: ParsedGoalContext
): RankedSeedKeyword[] {
  const { topic, location, intents, niche } = ctx
  const topicWords = new Set((topic || '').toLowerCase().split(/\s+/).filter((w) => w.length > 2))
  const loc = location?.toLowerCase()

  const scored: RankedSeedKeyword[] = keywords.map((kw) => {
    const k = kw.toLowerCase()
    let score = 45
    const reasons: string[] = []
    const kwWords = k.split(/\s+/)

    // Topic relevance (strongest signal)
    const matchCount = kwWords.filter((w) => topicWords.has(w)).length
    const topicMatch = matchCount / Math.max(kwWords.length, 1)
    if (topicMatch > 0) {
      score += Math.min(30, topicMatch * 35)
      if (matchCount >= 2) score += 5
      reasons.push('topic-relevant')
    }

    // Sweet spot: 2–4 words (best for seed expansion)
    const wordCount = kwWords.length
    if (wordCount >= 2 && wordCount <= 4) {
      score += 12
      reasons.push('good-breadth')
    } else if (wordCount === 5) {
      score += 5
    } else if (wordCount > 5) {
      score -= 20
      reasons.push('too-long')
    } else if (wordCount === 1) {
      if (kwWords[0].length < 5) score -= 15
      else score -= 5
      reasons.push('single-word')
    }

    // Real search phrase bonus
    if (REAL_PHRASE_BONUS.some((p) => k.includes(p))) {
      score += 8
      reasons.push('real-phrase')
    }

    if (loc && k.includes(loc)) {
      score += 10
      reasons.push('location-match')
    }

    if (intents?.includes('commercial') && /price|package|buy|deal|cost/.test(k)) {
      score += 10
      reasons.push('intent-match')
    }
    if (intents?.includes('informational') && /guide|tips|how to|best|ideas|examples/.test(k)) {
      score += 10
      reasons.push('intent-match')
    }

    if (niche === 'travel' && /tour|travel|holiday|vacation|itinerary|attraction|sightseeing|things to do/.test(k)) {
      score += 6
    }
    if (niche === 'software' && /software|tool|app|platform|alternative/.test(k)) {
      score += 6
    }

    // Penalties
    if (/^\?|how do i |what is the best way to |^how can i /i.test(k)) {
      score -= 40
      reasons.push('awkward')
    }
    if (/^vs$|^or$|^and$/.test(k) || kwWords.some((w) => w.length === 1)) {
      score -= 25
    }

    score = Math.max(0, Math.min(100, score))

    return { keyword: kw, score, reason: reasons.join(', ') || undefined }
  })

  return scored.sort((a, b) => b.score - a.score)
}
