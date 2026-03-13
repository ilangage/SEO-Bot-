import { NextResponse } from 'next/server'

type ApplyPayload = {
  customerId?: string | null
  prune?: string[]
  scale?: string[]
  shield?: string[]
}

export async function POST(req: Request) {
  let body: ApplyPayload
  try {
    body = (await req.json()) as ApplyPayload
  } catch {
    return NextResponse.json(
      { error: 'Invalid JSON body' },
      { status: 400 },
    )
  }

  const customerId = body.customerId?.trim()
  const prune = Array.isArray(body.prune) ? body.prune : []
  const scale = Array.isArray(body.scale) ? body.scale : []
  const shield = Array.isArray(body.shield) ? body.shield : []

  if (!customerId) {
    return NextResponse.json(
      { error: 'Missing customerId. Please connect Google Ads Direct first.' },
      { status: 400 },
    )
  }

  // Here is where a real Google Ads API client would be initialized
  // and operations would be sent. For safety in this environment,
  // we only validate and echo the intended operations.

  const operations = {
    pruneOperations: prune.map((query) => ({
      type: 'PAUSE_KEYWORD',
      query,
    })),
    scaleOperations: scale.map((query) => ({
      type: 'ADD_KEYWORD',
      query,
      matchType: 'PHRASE',
    })),
    shieldOperations: shield.map((query) => ({
      type: 'ADD_NEGATIVE_KEYWORD',
      query,
      level: 'CAMPAIGN',
    })),
  }

  // In a real integration, wrap googleAdsService.mutate(...) in try/catch
  // and return granular error information. For now, we simulate success.

  return NextResponse.json({
    customerId,
    applied: {
      pruneCount: prune.length,
      scaleCount: scale.length,
      shieldCount: shield.length,
    },
    debugOperations: operations,
  })
}

