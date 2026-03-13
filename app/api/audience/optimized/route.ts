import { NextResponse } from 'next/server'
import OpenAI from 'openai'

type AudienceOptimizedRequestBody = {
  keywords?: string[]
}

type OptimizedGroup = {
  ad_group_name: string
  headlines: string[]
  descriptions: string[]
}

type OptimizedResponse = {
  luxury: OptimizedGroup
  adventure: OptimizedGroup
}

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

function truncateByWords(text: string, max: number): string {
  const trimmed = text.trim()
  if (trimmed.length <= max) return trimmed
  const words = trimmed.split(/\s+/)
  const kept: string[] = []
  for (const word of words) {
    const tentative = kept.length === 0 ? word : `${kept.join(' ')} ${word}`
    if (tentative.length > max) break
    kept.push(word)
  }
  if (kept.length === 0) {
    return trimmed.slice(0, max).trim()
  }
  return kept.join(' ')
}

export async function POST(req: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      { error: 'Missing OPENAI_API_KEY' },
      { status: 500 }
    )
  }

  let body: AudienceOptimizedRequestBody
  try {
    body = (await req.json()) as AudienceOptimizedRequestBody
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body' },
      { status: 400 }
    )
  }

  const rawKeywords = Array.isArray(body.keywords) ? body.keywords : []
  const keywords = rawKeywords
    .map((k) => (typeof k === 'string' ? k.trim() : ''))
    .filter(Boolean)

  if (keywords.length === 0) {
    return NextResponse.json(
      { error: 'At least one keyword is required' },
      { status: 400 }
    )
  }

  const systemPrompt =
    'You are a senior Google Ads strategist for a Sri Lanka Travel Agency. You design high-performing search campaigns for Google Ads.'

  const userPrompt = `
We have a set of high-intent keywords for a Sri Lanka Travel Agency.

Your task:
1) Create TWO distinct ad groups:
   - "Luxury Seekers"
   - "Adventure Travelers"
2) For EACH ad group, generate:
   - 3 high-performing headlines (max 30 characters each, use as much of the limit as possible, but DO NOT cut words in the middle)
   - 2 descriptions (max 90 characters each, use as much of the limit as possible, but DO NOT cut words in the middle)
3) Tailor copy specifically to Sri Lanka travel.

Keywords:
${keywords.map((k) => `- ${k}`).join('\n')}

Respond in STRICT JSON ONLY (no markdown, no commentary) with this exact shape:
{
  "luxury": {
    "ad_group_name": "Luxury Seekers",
    "headlines": ["h1", "h2", "h3"],
    "descriptions": ["d1", "d2"]
  },
  "adventure": {
    "ad_group_name": "Adventure Travelers",
    "headlines": ["h1", "h2", "h3"],
    "descriptions": ["d1", "d2"]
  }
}
`.trim()

  try {
    const completion = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0.8,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    })

    const raw = completion.choices[0]?.message?.content ?? ''

    let parsed: OptimizedResponse
    try {
      parsed = JSON.parse(raw) as OptimizedResponse
    } catch {
      const match = raw.match(/\{[\s\S]*\}/)
      if (!match) {
        throw new Error('Unable to parse AI response as JSON')
      }
      parsed = JSON.parse(match[0]) as OptimizedResponse
    }

    const normalizeGroup = (group: Partial<OptimizedGroup> | undefined, fallbackName: string): OptimizedGroup => {
      const headlines = Array.isArray(group?.headlines)
        ? group!.headlines.map((h) => truncateByWords(String(h ?? ''), 30)).filter(Boolean)
        : []
      const descriptions = Array.isArray(group?.descriptions)
        ? group!.descriptions.map((d) => truncateByWords(String(d ?? ''), 90)).filter(Boolean)
        : []

      return {
        ad_group_name:
          typeof group?.ad_group_name === 'string' && group.ad_group_name.trim()
            ? truncateByWords(group.ad_group_name.trim(), 50)
            : fallbackName,
        headlines: headlines.slice(0, 3),
        descriptions: descriptions.slice(0, 2),
      }
    }

    const luxury = normalizeGroup(parsed.luxury, 'Luxury Seekers')
    const adventure = normalizeGroup(parsed.adventure, 'Adventure Travelers')

    return NextResponse.json({
      luxury,
      adventure,
    } satisfies OptimizedResponse)
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to generate optimized audience strategy'
    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}

