import type { SeedContext, SeedKeywordResult } from '@/types/seo'
import type { ISeedKeywordProvider } from './seedKeywordProvider'
import OpenAI from 'openai'
import { parseGoalContext } from '../parseGoalContext'

const DEFAULT_MAX = 20
const FALLBACK_MODEL = 'gpt-4.1-mini'

type OpenAiSeedResponse = {
  keywords: {
    keyword: string
    intent?: string
    audience?: string
    reason?: string
  }[]
  topic?: string
  subtopics?: string[]
  location?: string
  audience?: string
  intents?: string[]
  niche?: string
  intentSummary?: string
}

export class OpenAiSeedKeywordProvider implements ISeedKeywordProvider {
  private client: OpenAI | null

  constructor() {
    if (process.env.OPENAI_API_KEY) {
      this.client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
    } else {
      this.client = null
    }
  }

  async generate(goalText: string, context?: SeedContext): Promise<SeedKeywordResult> {
    // If no API key is configured, signal failure and let caller fall back.
    if (!this.client) {
      return {
        success: false,
        keywords: [],
        source: 'fallback',
        error: 'OPENAI_API_KEY not configured',
      }
    }

    const goal = goalText.trim()
    const maxSeeds = context?.maxSeeds ?? DEFAULT_MAX

    const parsed = parseGoalContext(goal)

    const system = [
      'You are an expert SEO strategist and keyword researcher.',
      'Given a business/SEO goal, generate high-quality seed keywords for keyword research tools.',
      'Return short, research-ready phrases (2–6 words), not long sentences.',
      'Prefer high-intent, commercially valuable queries while keeping some discovery / informational phrases.',
      'Respect the requested language, country, business type, and audience if provided.',
      `Return at most ${maxSeeds} seed keywords.`,
      'Respond ONLY as strict JSON following the given schema. Include a concise `intentSummary` field (max 2 short sentences) explaining what the user is trying to achieve and which search intent(s) you focused on.',
    ].join(' ')

    const userPayload = {
      goal,
      language: context?.language ?? 'en',
      country: context?.country ?? parsed.location,
      businessType: context?.businessType ?? parsed.businessType,
      targetAudience: context?.targetAudience ?? parsed.audience,
      parsedContext: parsed,
      maxSeeds,
    }

    const completion = await this.client.chat.completions.create({
      model: process.env.OPENAI_SEED_MODEL ?? FALLBACK_MODEL,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        {
          role: 'user',
          content: [
            'Using this input, generate the best seed keywords:',
            JSON.stringify(userPayload, null, 2),
          ].join('\n'),
        },
      ],
    })

    const content = completion.choices[0]?.message?.content ?? '{}'

    let data: OpenAiSeedResponse
    try {
      data = JSON.parse(content) as OpenAiSeedResponse
    } catch {
      return {
        success: false,
        keywords: [],
        source: 'llm',
        error: 'Failed to parse AI response for seed keywords',
      }
    }

    const rawKeywords = Array.isArray(data.keywords) ? data.keywords : []
    const keywords = rawKeywords
      .map((k) => (typeof k.keyword === 'string' ? k.keyword.trim() : ''))
      .filter(Boolean)
      .slice(0, maxSeeds)

    return {
      success: keywords.length > 0,
      keywords,
      rankedKeywords: rawKeywords.slice(0, maxSeeds).map((k, index) => ({
        keyword: k.keyword,
        score: maxSeeds - index,
        reason: k.reason,
      })),
      detectedTopic: data.topic ?? parsed.topic,
      detectedSubtopics: data.subtopics ?? parsed.subtopics,
      detectedLocation: data.location ?? parsed.location,
      detectedAudience: data.audience ?? parsed.audience,
      detectedIntent: data.intents ?? parsed.intents,
      detectedNiche: data.niche ?? parsed.niche,
      intentSummary: data.intentSummary,
      source: 'llm',
      syncTarget: 'enter-seed-keywords',
    }
  }
}

