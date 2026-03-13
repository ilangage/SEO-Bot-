import { NextResponse } from 'next/server';

/**
 * GET /api/dataforgeo-status
 * DataForSEO connection check - credentials + API reach (whitelist)
 */
export async function GET() {
  const rawLogin =
    process.env.DATAFORSEO_LOGIN ?? process.env.DFS_LOGIN ?? '';
  const rawPassword =
    process.env.DATAFORSEO_PASSWORD ?? process.env.DFS_PASSWORD ?? '';
  const login = rawLogin.replace(/^["'(]+|["')]+$/g, '').trim();
  const password = rawPassword.replace(/^["'(]+|["')]+$/g, '').trim();

  if (!login || !password) {
    return NextResponse.json(
      {
        connected: false,
        error: 'Credentials missing',
        hint: 'Add DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD to .env.local (file must start with a dot)',
      },
      { status: 401 }
    );
  }

  const auth = Buffer.from(`${login}:${password}`).toString('base64');

  try {
    const res = await fetch('https://api.dataforseo.com/v3/appendix/status', {
      method: 'GET',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
    });

    const data = await res.json();

    if (!res.ok) {
      return NextResponse.json({
        connected: false,
        error: data.status_message ?? res.statusText,
        statusCode: data.status_code ?? res.status,
      });
    }

    if (data.status_code === 20000) {
      return NextResponse.json({
        connected: true,
        message: 'DataForSEO connected successfully',
        status: data.status_message,
      });
    }

    return NextResponse.json({
      connected: false,
      error: data.status_message ?? 'Unknown error',
      statusCode: data.status_code,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error';
    return NextResponse.json(
      {
        connected: false,
        error: message,
        hint: 'Check IP whitelist in DataForSEO dashboard and internet connection',
      },
      { status: 502 }
    );
  }
}
