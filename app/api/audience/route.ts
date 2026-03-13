import { NextResponse } from 'next/server'
import OpenAI from 'openai'

type AudienceRequestBody = {
  keywords?: string[]
}

type AudienceStrategy = {
  ad_group_name: string
  headlines: string[]
  descriptions: string[]
  negative_keywords: string[]
  strategy_summary?: string
  funnel_labels?: {
    keyword: string
    stage: 'TOFU' | 'MOFU' | 'BOFU'
  }[]
  rsa_creatives?: {
    ad_group_name: string
    angle: string
    headlines: string[]
    descriptions: string[]
  }[]
  negative_clusters?: {
    theme: string
    keywords: string[]
  }[]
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

  let body: AudienceRequestBody
  try {
    body = (await req.json()) as AudienceRequestBody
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
    'You are a Strategic Google Ads Architect for a Sri Lanka Travel Agency. You design end-to-end Google Ads campaign structures (strategy, funnel, creatives, negatives) that are directly ready for implementation.'

  const userPrompt = `
Act as a Strategic Google Ads Architect.

Based on these keywords for a Sri Lanka Travel Agency:

1) Strategy Summary
- Write a 2-sentence summary describing:
  - The main campaign objective (e.g. bookings for luxury Sri Lanka tours).
  - The primary target markets or audiences (e.g. UK/DE couples, adventure travelers).

2) Funnel Labeling (TOFU / MOFU / BOFU)
- For each keyword, categorize it as:
  - TOFU (Awareness / research),
  - MOFU (Comparison / shortlisting),
  - BOFU (Booking / high intent).

3) RSA Creative Assets
- Imagine there is ONE core ad group for these keywords.
- Generate 10 high quality headlines and 4 descriptions.
- Each headline and description must:
  - Fit within Google Ads limits (headlines <= 30 characters, descriptions <= 90 characters),
  - Use as much of the limit as possible WITHOUT cutting words in half.
- Group each set of headlines+descriptions by an \"angle\" such as:
  - \"Luxury\", \"Price\", \"Adventure\", \"Family\", \"Safety\", \"Social proof\".
- You can reuse an angle across multiple lines if helpful.

4) Negative Clusters
- Propose 3-5 negative keyword THEMES (clusters), for example:
  - \"Jobs\" (jobs, salary, vacancy, careers, internship),
  - \"Low Budget\" (free, cheap, discount code, promo),
  - \"Irrelevant Intent\" (visa, embassy, news, map, wiki).
- For each theme, provide 3-8 example negative keywords.

Keywords:
${keywords.map((k) => `- ${k}`).join('\n')}

Respond in STRICT JSON ONLY with this shape (no markdown, no commentary):
{
  "ad_group_name": "string (max 50 chars)",
  "headlines": ["h1", "h2", "h3"],
  "descriptions": ["d1", "d2"],
  "negative_keywords": ["n1", "n2", "n3", "n4", "n5"],
  "strategy_summary": "2-sentence rationale for the campaign",
  "funnel_labels": [
    { "keyword": "keyword 1 exactly as given above", "stage": "TOFU" | "MOFU" | "BOFU" }
  ],
  "rsa_creatives": [
    {
      "ad_group_name": "string",
      "angle": "Luxury | Price | Adventure | Family | Safety | Social proof | Other",
      "headlines": ["up to 10 headlines total across all objects"],
      "descriptions": ["up to 4 descriptions total across all objects"]
    }
  ],
  "negative_clusters": [
    {
      "theme": "Jobs | Low Budget | Irrelevant Intent | Other",
      "keywords": ["neg1", "neg2", "neg3"]
    }
  ]
}
`.trim()

  try {
    const completion = await client.chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0.7,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    })

    const raw = completion.choices[0]?.message?.content ?? ''

    let parsed: AudienceStrategy
    try {
      // Try direct JSON parse first
      parsed = JSON.parse(raw) as AudienceStrategy
    } catch {
      // Fallback: attempt to extract the first JSON object
      const match = raw.match(/\{[\s\S]*\}/)
      if (!match) {
        throw new Error('Unable to parse AI response as JSON')
      }
      parsed = JSON.parse(match[0]) as AudienceStrategy
    }

    const safeArray = (value: unknown): string[] =>
      Array.isArray(value)
        ? value
            .map((v) => (typeof v === 'string' ? v.trim() : ''))
            .filter(Boolean)
        : []

    let headlines = safeArray(parsed.headlines)
    let descriptions = safeArray(parsed.descriptions)
    let negativeKeywords = safeArray(parsed.negative_keywords)

    // Enforce counts
    headlines = headlines.slice(0, 3)
    descriptions = descriptions.slice(0, 2)
    negativeKeywords = negativeKeywords.slice(0, 5)

    // Truncate to character limits
    headlines = headlines.map((h) =>
      h.length > 30 ? h.slice(0, 30).trim() : h
    )
    descriptions = descriptions.map((d) =>
      d.length > 90 ? d.slice(0, 90).trim() : d
    )

    const adGroupNameRaw =
      typeof parsed.ad_group_name === 'string'
        ? parsed.ad_group_name.trim()
        : 'Sri Lanka Travel - Core'
    const ad_group_name =
      adGroupNameRaw.length > 50
        ? adGroupNameRaw.slice(0, 50).trim()
        : adGroupNameRaw

    const strategy: AudienceStrategy = {
      ad_group_name,
      headlines,
      descriptions,
      negative_keywords: negativeKeywords,
      strategy_summary:
        typeof parsed.strategy_summary === 'string'
          ? parsed.strategy_summary.trim()
          : undefined,
      funnel_labels: Array.isArray(parsed.funnel_labels)
        ? parsed.funnel_labels
            .map((f) => {
              if (
                !f ||
                typeof f.keyword !== 'string' ||
                !['TOFU', 'MOFU', 'BOFU'].includes(f.stage as string)
              ) {
                return null
              }
              return {
                keyword: f.keyword.trim(),
                stage: f.stage as 'TOFU' | 'MOFU' | 'BOFU',
              }
            })
            .filter((x): x is { keyword: string; stage: 'TOFU' | 'MOFU' | 'BOFU' } => !!x)
        : undefined,
      rsa_creatives: Array.isArray(parsed.rsa_creatives)
        ? parsed.rsa_creatives
            .map((c) => {
              if (!c || typeof c.ad_group_name !== 'string' || typeof c.angle !== 'string') {
                return null
              }
              return {
                ad_group_name: c.ad_group_name.trim(),
                angle: c.angle.trim(),
                headlines: safeArray(c.headlines),
                descriptions: safeArray(c.descriptions),
              }
            })
            .filter(
              (
                x,
              ): x is {
                ad_group_name: string
                angle: string
                headlines: string[]
                descriptions: string[]
              } => !!x,
            )
        : undefined,
      negative_clusters: Array.isArray(parsed.negative_clusters)
        ? parsed.negative_clusters
            .map((n) => {
              if (!n || typeof n.theme !== 'string') return null
              return {
                theme: n.theme.trim(),
                keywords: safeArray(n.keywords),
              }
            })
            .filter(
              (
                x,
              ): x is {
                theme: string
                keywords: string[]
              } => !!x,
            )
        : undefined,
    }

    return NextResponse.json(strategy)
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Failed to generate audience strategy'
    return NextResponse.json(
      { error: message },
      { status: 500 }
    )
  }
}

