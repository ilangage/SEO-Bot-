import type { ParsedGoalContext } from '@/types/seo'

function addUnique(arr: string[], ...items: string[]) {
  const set = new Set(arr.map((s) => s.toLowerCase()))
  for (const s of items) {
    const k = s.trim().toLowerCase()
    if (k && !set.has(k)) {
      set.add(k)
      arr.push(s.trim())
    }
  }
}

export function generateKeywordCandidates(ctx: ParsedGoalContext): string[] {
  const { topic, location, intents, niche, modifiers } = ctx
  const candidates: string[] = []

  if (!topic) return candidates

  const base = topic.trim().toLowerCase()
  const loc = location?.trim().toLowerCase()
  const baseHasLoc = loc && base.includes(loc)
  const fullBase = baseHasLoc || !loc ? base : `${loc} ${base}`
  const isTravel = niche === 'travel'

  // Strong root seeds (always add)
  addUnique(candidates, base, fullBase)

  // Location-aware (only if location present and not already in base)
  if (loc) {
    if (isTravel) {
      addUnique(
        candidates,
        `${fullBase} packages`,
        `${fullBase} tours`,
        `${fullBase} guide`,
        `${fullBase} attractions`,
        `things to do in ${loc}`,
        `best places to visit in ${loc}`,
        `${fullBase} travel tips`,
        `${fullBase} itinerary`,
        `${fullBase} vacation packages`,
        `${fullBase} holiday packages`,
        `${fullBase} private tours`,
        `${fullBase} sightseeing`
      )
    } else {
      addUnique(candidates, `${base} in ${loc}`, `${base} ${loc}`, `${loc} ${base}`)
    }
  }

  const hasCommercial = intents?.some((i) => ['commercial', 'transactional'].includes(i))
  const hasInfo = intents?.some((i) => ['informational', 'research'].includes(i))
  const hasLocal = intents?.includes('local')
  const hasComparison = intents?.includes('comparison')

  if (hasCommercial) {
    addUnique(
      candidates,
      `${fullBase} price`,
      `${fullBase} packages`,
      `buy ${fullBase}`,
      `${fullBase} deals`,
      `${fullBase} near me`,
      `${fullBase} cost`
    )
  }
  if (hasInfo) {
    addUnique(
      candidates,
      `${fullBase} guide`,
      `${fullBase} tips`,
      `best ${fullBase}`,
      `how to ${fullBase}`,
      `${fullBase} ideas`,
      `${fullBase} examples`
    )
  }
  if (hasLocal) {
    addUnique(candidates, `${base} near me`, `best ${base} near me`, `${fullBase} near me`)
  }
  if (hasComparison) {
    addUnique(candidates, `${base} vs`, `${base} alternative`, `best ${base} alternative`, `compare ${base}`)
  }

  if (modifiers?.includes('best')) addUnique(candidates, `best ${fullBase}`)
  if (modifiers?.includes('top')) addUnique(candidates, `top ${fullBase}`)
  if (modifiers?.includes('guide')) addUnique(candidates, `${fullBase} guide`)
  if (modifiers?.includes('packages')) addUnique(candidates, `${fullBase} packages`)

  // Fallback: always add high-value seed patterns when no strong intent
  if (!hasCommercial && !hasInfo) {
    addUnique(
      candidates,
      `${fullBase} guide`,
      `${fullBase} tips`,
      `best ${fullBase}`,
      `${fullBase} packages`,
      `${fullBase} near me`
    )
  }

  // Niche-specific
  if (niche === 'software') {
    addUnique(candidates, `${base}`, `best ${base}`, `${base} software`, `${base} tools`, `${base} alternatives`)
  }
  if (niche === 'finance') {
    addUnique(candidates, `${base} rates`, `${base} comparison`, `best ${base}`, `${base} calculator`)
  }
  if (niche === 'legal') {
    addUnique(candidates, `${base} lawyer`, `best ${base}`, `${base} near me`, `${base} cost`)
  }
  if (niche === 'healthcare') {
    addUnique(candidates, `${base} near me`, `best ${base}`, `${base} cost`, `${base} review`)
  }
  if (niche === 'real estate') {
    addUnique(candidates, `${base} for sale`, `${base} for rent`, `best ${base}`, `${base} near me`)
  }
  if (niche === 'marketing') {
    addUnique(candidates, `${base} agency`, `best ${base}`, `${base} services`, `${base} company`)
  }

  return candidates.filter((k) => k && k.split(/\s+/).length <= 6)
}
