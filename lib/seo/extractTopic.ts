const STOP_WORDS = new Set([
  'i', 'want', 'need', 'find', 'keywords', 'seo', 'the', 'and', 'or', 'to', 'a', 'an',
  'for', 'targeting', 'from', 'about', 'buyer', 'commercial', 'informational', 'blog',
  'that', 'this', 'these', 'those', 'with', 'when', 'where', 'how', 'good', 'get', 'things',
])

const TYPOS: Record<string, string> = {
  packges: 'packages',
  pakages: 'packages',
  intend: 'intent',
  vist: 'visit',
  visist: 'visit',
  tur: 'tour',
  turs: 'tours',
}

const PHRASE_PATTERNS = [
  /(?:keywords?|seo)\s+for\s+([\w\s'-]+?)(?:\s+targeting|\s+in\s|\s*$|,)/i,
  /(?:want|need)\s+(?:buyer|commercial|informational)?\s*keywords?\s*[,:]?\s*([\w\s'-]+?)(?:\s+targeting|\s+from|\s*$|,)/i,
  /(?:things to do|best places)\s+in\s+([\w\s]+?)(?:\s|$|,)/i,
  /([\w\s]+?(?:tour|tours|visit|travel|holiday)(?:\s+packages?|\s+trips?|\s+deals?)?)/i,
  /([\w\s]{4,})\s+packages?/i,
  /(?:best|top|guide to)\s+([\w\s'-]{3,40}?)(?:\s+for|\s+in|\s*$|,)/i,
]

function normalizeTypos(text: string): string {
  let out = text.toLowerCase()
  for (const [typo, fix] of Object.entries(TYPOS)) {
    out = out.replace(new RegExp(`\\b${typo}\\b`, 'gi'), fix)
  }
  return out
}

export function extractTopic(goal: string): string {
  const normalized = normalizeTypos(goal)
  const lower = normalized.replace(/[^\w\s'-]/g, ' ').replace(/\s+/g, ' ').trim()

  for (const re of PHRASE_PATTERNS) {
    const m = goal.match(re) || normalized.match(re)
    if (m?.[1]) {
      const extracted = normalizeTypos(m[1]).replace(/[^\w\s'-]/g, ' ').replace(/\s+/g, ' ').trim()
      const words = extracted.split(/\s+/).filter((w) => w.length > 1 && !STOP_WORDS.has(w))
      if (words.length >= 1) return words.slice(0, 6).join(' ')
    }
  }

  const words = lower.split(/\s+/).filter((w) => w.length > 1 && !STOP_WORDS.has(w))
  return words.slice(0, 5).join(' ') || ''
}
