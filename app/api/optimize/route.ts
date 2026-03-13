import { NextResponse } from 'next/server'
import OpenAI from 'openai'

type SearchTermRow = {
  query: string
  clicks: number
  cost: number
  conversions: number
}

type OptimizeRequestBody = {
  terms?: SearchTermRow[]
}

type OptimizationPlan = {
  money_leakers: SearchTermRow[]
  hidden_gems: SearchTermRow[]
  negatives: SearchTermRow[]
}

const client = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

export async function POST(req: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json(
      { error: 'Missing OPENAI_API_KEY' },
      { status: 500 }
    )
  }

  let body: OptimizeRequestBody
  try {
    body = (await req.json()) as OptimizeRequestBody
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body' },
      { status: 400 }
    )
  }

  const rawTerms = Array.isArray(body.terms) ? body.terms : []
  const terms: SearchTermRow[] = rawTerms
    .map((t) => ({
      query: String(t.query ?? '').trim(),
      clicks: Number(t.clicks ?? 0) || 0,
      cost: Number(t.cost ?? 0) || 0,
      conversions: Number(t.conversions ?? 0) || 0,
    }))
    .filter((t) => t.query)

  if (terms.length === 0) {
    return NextResponse.json(
      { error: 'At least one search term row is required' },
      { status: 400 }
    )
  }

  const systemPrompt =
    'You are an elite Google Ads Performance Marketer focused on continuous optimization. You identify waste, winners, and negatives from search term data.'

  const tableLines = terms
    .map(
      (t) =>
        `${t.query}\tClicks=${t.clicks}\tCost=${t.cost.toFixed(
          2
        )}\tConversions=${t.conversions}`
    )
    .join('\n')

  const userPrompt = `
Act as an elite Google Ads Performance Marketer.

Analyze these search terms with metrics:
<search_terms>
${tableLines}
</search_terms>

Your tasks:
1) Identify "Money Leakers": queries with significant cost and 0 conversions that should be reduced or paused.
2) Identify "Hidden Gems": queries with good conversions and efficient cost that should be scaled or added as keywords.
3) Identify clearly irrelevant terms that should be added as negatives.

Respond in STRICT JSON ONLY (no markdown, no commentary) with this exact shape:
{
  "money_leakers": [
    { "query": "string", "clicks": number, "cost": number, "conversions": number }
  ],
  "hidden_gems": [
    { "query": "string", "clicks": number, "cost": number, "conversions": number }
  ],
  "negatives": [
    { "query": "string", "clicks": number, "cost": number, "conversions": number }
  ]
}
`.trim()

  try {
    const completion = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0.2,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    })

    const raw = completion.choices[0]?.message?.content ?? ''

    let parsed: OptimizationPlan
    try {
      parsed = JSON.parse(raw) as OptimizationPlan
    } catch {
      const match = raw.match(/\{[\s\S]*\}/)
      if (!match) {
        throw new Error('Unable to parse AI response as JSON')
      }
      parsed = JSON.parse(match[0]) as OptimizationPlan
    }

    const normalizeList = (value: unknown): SearchTermRow[] =>
      Array.isArray(value)
        ? (value as any[])
            .map((t) => ({
              query: String(t.query ?? '').trim(),
              clicks: Number(t.clicks ?? 0) || 0,
              cost: Number(t.cost ?? 0) || 0,
              conversions: Number(t.conversions ?? 0) || 0,
            }))
            .filter((t) => t.query)
        : []

    const money_leakers = normalizeList(parsed.money_leakers)
    const hidden_gems = normalizeList(parsed.hidden_gems)
    const negatives = normalizeList(parsed.negatives)

    return NextResponse.json({
      money_leakers,
      hidden_gems,
      negatives,
    } satisfies OptimizationPlan)
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : 'Failed to generate optimization plan'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

