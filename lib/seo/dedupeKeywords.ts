function similarity(a: string, b: string): number {
  const sa = new Set(a.split(/\s+/))
  const sb = new Set(b.split(/\s+/))
  let overlap = 0
  for (const w of sa) {
    if (sb.has(w)) overlap++
  }
  return overlap / Math.max(sa.size, sb.size, 1)
}

export function dedupeKeywords(keywords: string[]): string[] {
  const seen = new Set<string>()
  const result: string[] = []

  for (const kw of keywords) {
    const k = (typeof kw === 'string' ? kw : '').trim().toLowerCase()
    if (!k || seen.has(k)) continue

    let isNearDup = false
    for (const existing of result) {
      if (k === existing) {
        isNearDup = true
        break
      }
      if (similarity(k, existing) >= 0.9) {
        isNearDup = true
        break
      }
    }
    if (isNearDup) continue

    seen.add(k)
    result.push(k)
  }

  return result
}
