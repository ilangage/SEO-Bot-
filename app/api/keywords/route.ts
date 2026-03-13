import { NextResponse } from 'next/server'
import { checkRateLimit } from '@/lib/rate-limit'

const MAX_SEED_KEYWORDS = 20

type KeywordsRequestBody = {
  keyword?: string
  keywords?: string[]
  location_code?: number
  location_name?: string
  language_code?: string
  date_from?: string
  date_to?: string
}

type MonthlySearch = { year?: number; month?: number; search_volume?: number }

type DfResultItem = {
  keyword?: string
  search_volume?: number
  cpc?: number
  competition?: number
  monthly_searches?: MonthlySearch[]
}

function flattenAndDedupeResults(tasks: { result?: unknown[] }[]): DfResultItem[] {
  const seen = new Set<string>()
  const out: DfResultItem[] = []

  function addItem(row: DfResultItem & { monthly_searches?: unknown }) {
    const kw = (row.keyword ?? '').trim().toLowerCase()
    if (!kw || seen.has(kw)) return
    seen.add(kw)
    const ms = Array.isArray(row.monthly_searches) ? row.monthly_searches as MonthlySearch[] : []
    out.push({
      keyword: row.keyword ?? '',
      search_volume: row.search_volume ?? null,
      cpc: row.cpc ?? null,
      competition: row.competition ?? null,
      monthly_searches: ms,
    })
  }

  for (const task of tasks) {
    const result = task?.result
    if (!Array.isArray(result)) continue
    for (const item of result) {
      if (Array.isArray(item)) {
        item.forEach((row) => addItem(row as DfResultItem))
      } else {
        addItem(item as DfResultItem)
      }
    }
  }
  return out
}

export async function POST(req: Request) {
  const { allowed, retryAfter } = checkRateLimit(req)
  if (!allowed) {
    return NextResponse.json(
      { error: 'Too many requests. Please try again later.', retryAfter },
      { status: 429, headers: retryAfter ? { 'Retry-After': String(retryAfter) } : undefined }
    )
  }

  const rawLogin =
    process.env.DATAFORSEO_LOGIN ?? process.env.DFS_LOGIN ?? ''
  const rawPassword =
    process.env.DATAFORSEO_PASSWORD ?? process.env.DFS_PASSWORD ?? ''
  const login = rawLogin.replace(/^["'(]+|["')]+$/g, '').trim()
  const password = rawPassword.replace(/^["'(]+|["')]+$/g, '').trim()

  if (!login || !password) {
    return NextResponse.json(
      { error: 'Missing DataForSEO credentials' },
      { status: 500 }
    )
  }

  let body: KeywordsRequestBody
  try {
    body = (await req.json()) as KeywordsRequestBody
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body' },
      { status: 400 }
    )
  }

  const locationCode = body.location_code
  const locationName = body.location_name?.trim()
  const languageCode = body.language_code ?? 'en'
  const dateFrom = body.date_from?.trim()
  const dateTo = body.date_to?.trim()

  const rawList = Array.isArray(body.keywords)
    ? body.keywords
    : body.keyword
      ? [body.keyword]
      : []
  const seedKeywords = rawList
    .map((k) => (typeof k === 'string' ? k.trim() : ''))
    .filter(Boolean)
    .slice(0, MAX_SEED_KEYWORDS)

  const hasLocation = locationCode != null || (locationName && locationName.length > 0)
  if (!seedKeywords.length || !hasLocation) {
    return NextResponse.json(
      {
        error: 'At least one keyword and location (location_code or location_name) are required. Maximum 20 seed keywords.',
      },
      { status: 400 }
    )
  }

  const auth = Buffer.from(`${login}:${password}`).toString('base64')

  const taskPayload: Record<string, unknown> = {
    keywords: seedKeywords,
    language_code: languageCode,
  }
  if (locationName) {
    taskPayload.location_name = locationName
  } else if (locationCode != null) {
    taskPayload.location_code = locationCode
  }
  if (dateFrom) taskPayload.date_from = dateFrom
  if (dateTo) taskPayload.date_to = dateTo

  try {
    const dfResponse = await fetch(
      'https://api.dataforseo.com/v3/keywords_data/google_ads/keywords_for_keywords/live',
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([taskPayload]),
      }
    )

    const data = await dfResponse.json()

    if (!dfResponse.ok || data.status_code !== 20000) {
      const statusMessage =
        data?.status_message ?? dfResponse.statusText ?? 'Unknown error'
      return NextResponse.json(
        {
          error: 'DataForSEO request failed',
          status_code: data?.status_code ?? dfResponse.status,
          status_message: statusMessage,
        },
        { status: 502 }
      )
    }

    const tasks = Array.isArray(data.tasks) ? data.tasks : []
    // Check task-level errors (e.g. 40207 IP not whitelisted, 40210 no credits, 40102 no results)
    const firstTask = tasks[0] as { status_code?: number; status_message?: string } | undefined
    if (firstTask && firstTask.status_code !== 20000 && firstTask.status_code !== undefined) {
      const msg = firstTask.status_message ?? `Error ${firstTask.status_code}`
      return NextResponse.json(
        {
          error: 'DataForSEO request failed',
          status_code: firstTask.status_code,
          status_message: msg,
        },
        { status: 502 }
      )
    }

    const keywords = flattenAndDedupeResults(tasks)

    // Fetch top competitor domains from SERP for the first keyword
    let competitorDomains: string[] = []
    const primaryKeyword = seedKeywords[0]
    if (primaryKeyword) {
      try {
        const serpPayload: Record<string, unknown> = {
          keyword: primaryKeyword,
          language_code: languageCode,
          depth: 10,
        }
        if (locationName) {
          serpPayload.location_name = locationName
        } else if (locationCode != null) {
          serpPayload.location_code = locationCode
        }

        const serpResponse = await fetch(
          'https://api.dataforseo.com/v3/serp/google/organic/live/regular',
          {
            method: 'POST',
            headers: {
              Authorization: `Basic ${auth}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify([serpPayload]),
          }
        )
        const serpData = await serpResponse.json()

        if (serpResponse.ok && serpData.status_code === 20000) {
          const serpTasks = Array.isArray(serpData.tasks) ? serpData.tasks : []
          const seen = new Set<string>()
          for (const task of serpTasks) {
            const result = task?.result
            if (!Array.isArray(result)) continue
            for (const serp of result) {
              const items = serp?.items ?? []
              for (const item of items) {
                const type = item?.type
                const domain = typeof item?.domain === 'string' ? item.domain.trim() : ''
                if (!domain) continue
                // Include organic and featured_snippet (both have competitor URLs)
                if (type === 'organic' || type === 'featured_snippet') {
                  const normalized = domain.replace(/^www\./i, '').toLowerCase()
                  if (normalized && !seen.has(normalized)) {
                    seen.add(normalized)
                    competitorDomains.push(normalized)
                    if (competitorDomains.length >= 5) break
                  }
                }
              }
              if (competitorDomains.length >= 5) break
            }
            if (competitorDomains.length >= 5) break
          }
        }
      } catch {
        // SERP fetch is optional; don't fail the whole request
      }
    }

    return NextResponse.json({
      input: {
        keywords: seedKeywords,
        location_code: locationCode ?? null,
        location_name: locationName ?? null,
        language_code: languageCode,
      },
      keywords,
      competitorDomains,
    })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error'
    return NextResponse.json(
      {
        error: 'Failed to contact DataForSEO',
        message,
      },
      { status: 502 }
    )
  }
}

