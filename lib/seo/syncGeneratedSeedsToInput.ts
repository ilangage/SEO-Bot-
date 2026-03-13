/**
 * Sync generated seed keywords into the Enter Seed Keywords input state.
 * Default: replace. Optional: merge with existing.
 */
export function syncGeneratedSeedsToInput(
  keywords: string[],
  existingSeeds: string[] = [],
  mode: 'replace' | 'merge' = 'replace'
): string[] {
  const normalized = keywords.map((k) => k.trim().toLowerCase()).filter(Boolean)
  const seen = new Set<string>()

  if (mode === 'replace') {
    for (const k of normalized) {
      if (!seen.has(k)) seen.add(k)
    }
    return [...seen]
  }

  // merge: existing first, then add new
  for (const k of existingSeeds) {
    const n = k.trim().toLowerCase()
    if (n && !seen.has(n)) seen.add(n)
  }
  for (const k of normalized) {
    if (!seen.has(k)) seen.add(k)
  }
  return [...seen]
}
