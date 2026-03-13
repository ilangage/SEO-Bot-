const AUDIENCE_PATTERNS = [
  { pattern: /travelers?\s+from\s+(\w+(?:\s+\w+)?)/i, audience: 'travelers' },
  { pattern: /target(?:ing)?\s+(\w+(?:\s+\w+)?)/i, audience: 'target' },
  { pattern: /for\s+(\w+)\s+(?:travelers|tourists|users|customers)/i, audience: 'audience' },
  { pattern: /(\w+)\s+audience/i, audience: 'audience' },
  { pattern: /b2b|b2c|businesses|consumers/i, audience: 'business' },
  { pattern: /small\s+business|startups?|enterprise/i, audience: 'business' },
]

export function detectAudience(goal: string): string | undefined {
  const lower = goal.toLowerCase()
  for (const { pattern } of AUDIENCE_PATTERNS) {
    const m = goal.match(pattern)
    if (m) return m[1]?.trim() || m[0]?.trim()
  }
  return undefined
}
