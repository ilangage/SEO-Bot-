import type { SeedContext, SeedKeywordResult } from '@/types/seo'
import type { ISeedKeywordProvider } from './seedKeywordProvider'
import { parseGoalContext } from '../parseGoalContext'
import { generateKeywordCandidates } from '../generateKeywordCandidates'
import { normalizeKeywords } from '../normalizeKeywords'
import { dedupeKeywords } from '../dedupeKeywords'
import { scoreSeedKeywords } from '../scoreSeedKeywords'

const DEFAULT_MAX = 20

export class MockSeedKeywordProvider implements ISeedKeywordProvider {
  async generate(goalText: string, context?: SeedContext): Promise<SeedKeywordResult> {
    await new Promise((r) => setTimeout(r, 1200 + Math.random() * 800))
    const maxSeeds = context?.maxSeeds ?? DEFAULT_MAX

    const ctx = parseGoalContext(goalText)
    const candidates = generateKeywordCandidates(ctx)
    const normalized = normalizeKeywords(candidates)
    const deduped = dedupeKeywords(normalized)
    const scored = scoreSeedKeywords(deduped, ctx)
    let top = scored
      .filter((s) => s.score >= 15)
      .slice(0, maxSeeds)
      .map((s) => s.keyword)

    if (top.length < 5 && ctx.topic) {
      const seen = new Set(top.map((k) => k.toLowerCase()))
      const fallbacks = [
        ctx.topic,
        `best ${ctx.topic}`,
        `${ctx.topic} guide`,
        `${ctx.topic} tips`,
        `${ctx.topic} near me`,
      ]
      for (const f of fallbacks) {
        const k = f.trim().toLowerCase()
        if (k && !seen.has(k)) {
          seen.add(k)
          top.push(k)
        }
      }
      top = top.slice(0, maxSeeds)
    }

    return {
      success: top.length > 0,
      keywords: top,
      rankedKeywords: scored.slice(0, maxSeeds),
      detectedTopic: ctx.topic,
      detectedSubtopics: ctx.subtopics,
      detectedLocation: ctx.location,
      detectedAudience: ctx.audience,
      detectedIntent: ctx.intents,
      detectedNiche: ctx.niche,
      source: 'mock-ai',
      syncTarget: 'enter-seed-keywords',
    }
  }
}
