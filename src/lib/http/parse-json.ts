import { NextResponse } from 'next/server';

export type ParseJsonResult<T = unknown> =
  | { ok: true; data: T }
  | { ok: false; response: NextResponse };

/**
 * Safely parses a Request JSON body, returning a 400 NextResponse instead of
 * letting a SyntaxError bubble up as a 500 Internal Server Error.
 */
export async function parseJsonBody<T = unknown>(
  request: Request,
  errorMessage = 'Invalid JSON request body.'
): Promise<ParseJsonResult<T>> {
  try {
    const data = (await request.json()) as T;
    return { ok: true, data };
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: errorMessage }, { status: 400 }),
    };
  }
}
