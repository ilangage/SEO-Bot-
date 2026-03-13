export function normalizeKeywords(keywords: string[]): string[] {
  return keywords
    .map((kw) =>
      kw
        .trim()
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .replace(/[^\w\s'-]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
    )
    .filter((k) => k.length >= 3 && k.split(/\s+/).length <= 6)
}
