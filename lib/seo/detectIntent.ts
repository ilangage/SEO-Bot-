const INTENT_SIGNALS: Record<string, string[]> = {
  commercial: ['buy', 'packages', 'pricing', 'price', 'for sale', 'order', 'purchase', 'packages', 'deals'],
  transactional: ['book', 'buy', 'order', 'sign up', 'subscribe', 'get started'],
  informational: ['guide', 'tips', 'how to', 'what is', 'learn', 'ideas', 'tutorial', 'blog'],
  navigational: ['login', 'website', 'official', 'homepage'],
  local: ['near me', 'local', 'nearby', 'in my area'],
  comparison: ['vs', 'compare', 'alternative', 'versus', 'alternatives'],
  research: ['best', 'top', 'review', 'compared', 'reviews'],
}

export function detectIntent(goal: string): string[] {
  const lower = goal.toLowerCase()
  const intents: string[] = []
  for (const [intent, signals] of Object.entries(INTENT_SIGNALS)) {
    if (signals.some((s) => lower.includes(s))) intents.push(intent)
  }
  if (lower.includes('buyer') || lower.includes('commercial')) intents.push('commercial')
  if (lower.includes('blog') || lower.includes('informational')) intents.push('informational')
  return [...new Set(intents)]
}
