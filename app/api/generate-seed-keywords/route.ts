import { NextResponse } from 'next/server'
import { generateSeedKeywords } from '@/lib/seo/generateSeedKeywords'
import { checkRateLimit } from '@/lib/rate-limit'
import type { SeedContext } from '@/types/seo'

export const runtime = 'nodejs'

/**
 * POST /api/generate-seed-keywords
 * Body: { goal: string, context?: SeedContext }
 * Returns: SeedKeywordResult
 */
export async function POST(req: Request) {
  try {
    const { allowed } = checkRateLimit(req)
    if (!allowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429 }
      )
    }

    const body = await req.json().catch(() => ({}))
    const goal = typeof body?.goal === 'string' ? body.goal.trim() : ''
    if (!goal) {
      return NextResponse.json(
        { success: false, error: 'Missing or invalid goal text', keywords: [] },
        { status: 400 }
      )
    }

    const context: SeedContext | undefined = body.context
      ? {
          language: body.context.language,
          country: body.context.country,
          businessType: body.context.businessType,
          targetAudience: body.context.targetAudience,
          maxSeeds: body.context.maxSeeds,
          syncMode: body.context.syncMode,
        }
      : undefined

    const result = await generateSeedKeywords(goal, context)
    return NextResponse.json(result)
  } catch (err) {
    console.error('[generate-seed-keywords]', err)
    return NextResponse.json(
      {
        success: false,
        keywords: [],
        error: 'Failed to generate seed keywords',
        source: 'fallback',
      },
      { status: 500 }
    )
  }
}
