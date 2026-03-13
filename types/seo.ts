/**
 * SEO seed keyword generation types
 */

export type SeedContext = {
  language?: string
  country?: string
  businessType?: string
  targetAudience?: string
  maxSeeds?: number
  syncMode?: 'replace' | 'merge'
}

export type ParsedGoalContext = {
  topic?: string
  subtopics?: string[]
  location?: string
  audience?: string
  intents?: string[]
  niche?: string
  businessType?: string
  modifiers?: string[]
  confidence?: number
}

export type RankedSeedKeyword = {
  keyword: string
  score: number
  reason?: string
}

export type SeedKeywordResult = {
  success: boolean
  keywords: string[]
  rankedKeywords?: RankedSeedKeyword[]
  detectedTopic?: string
  detectedSubtopics?: string[]
  detectedLocation?: string
  detectedAudience?: string
  detectedIntent?: string[]
  detectedNiche?: string
  intentSummary?: string
  source: 'mock-ai' | 'llm' | 'fallback'
  syncTarget?: 'enter-seed-keywords'
  error?: string
}
