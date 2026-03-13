import { NextResponse } from 'next/server'

/**
 * GET /api/keywords-debug
 * Test DataForSEO connection and return raw response (no credentials).
 * Use ?keyword=seo&location=2840 to test.
 */
export async function GET() {
  if (process.env.NODE_ENV === 'production') {
    return new Response(null, { status: 404 })
  }
  const rawLogin =
    process.env.DATAFORSEO_LOGIN ?? process.env.DFS_LOGIN ?? ''
  const rawPassword =
    process.env.DATAFORSEO_PASSWORD ?? process.env.DFS_PASSWORD ?? ''
  const login = rawLogin.replace(/^["'(]+|["')]+$/g, '').trim()
  const password = rawPassword.replace(/^["'(]+|["')]+$/g, '').trim()

  if (!login || !password) {
    return NextResponse.json({
      ok: false,
      error: 'Missing DATAFORSEO_LOGIN or DATAFORSEO_PASSWORD in .env.local',
      hint: 'Add credentials to .env.local (file must start with a dot)',
    })
  }

  const { searchParams } = new URL(req.url)
  const keyword = searchParams.get('keyword') ?? 'seo'
  const locationCode = parseInt(searchParams.get('location') ?? '2840', 10)

  const auth = Buffer.from(`${login}:${password}`).toString('base64')

  try {
    const dfResponse = await fetch(
      'https://api.dataforseo.com/v3/keywords_data/google_ads/keywords_for_keywords/live',
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify([
          {
            keywords: [keyword],
            location_code: locationCode,
            language_code: 'en',
          },
        ]),
      }
    )

    const data = await dfResponse.json()

    // Return safe debug info (no credentials)
    return NextResponse.json({
      ok: dfResponse.ok,
      httpStatus: dfResponse.status,
      status_code: data.status_code,
      status_message: data.status_message,
      tasks_count: data.tasks_count,
      tasks_error: data.tasks_error,
      first_task: Array.isArray(data.tasks) && data.tasks[0]
        ? {
            status_code: data.tasks[0].status_code,
            status_message: data.tasks[0].status_message,
            result_count: data.tasks[0].result_count,
            result_sample: Array.isArray(data.tasks[0].result)
              ? data.tasks[0].result.slice(0, 2)
              : null,
          }
        : null,
      common_errors: {
        40207: 'IP not whitelisted – add your IP at https://app.dataforseo.com/api-dashboard',
        40210: 'Insufficient funds – add balance at DataForSEO',
        40102: 'No Search Results – Google Ads returned no data for this keyword',
      },
    })
  } catch (err) {
    return NextResponse.json({
      ok: false,
      error: err instanceof Error ? err.message : 'Network error',
    })
  }
}
