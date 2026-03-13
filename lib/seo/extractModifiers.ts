const COMMERCIAL_MODIFIERS = ['best', 'top', 'cheap', 'affordable', 'premium', 'luxury', 'buy', 'price', 'packages', 'deals']
const INFO_MODIFIERS = ['guide', 'tips', 'how to', 'what is', 'ideas', 'examples', 'tutorial']
const LOCAL_MODIFIERS = ['near me', 'local', 'in [city]', 'in [country]']
const COMPARISON_MODIFIERS = ['vs', 'compare', 'alternative', 'alternative to']

export function extractModifiers(goal: string): string[] {
  const lower = goal.toLowerCase()
  const found: string[] = []
  for (const m of [...COMMERCIAL_MODIFIERS, ...INFO_MODIFIERS, ...COMPARISON_MODIFIERS]) {
    if (lower.includes(m) && !found.includes(m)) found.push(m)
  }
  if (lower.includes('near me') || lower.includes('local')) found.push('local')
  return found
}
