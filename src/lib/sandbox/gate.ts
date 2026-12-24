import { NextResponse } from 'next/server';

export function isSandboxEnabled(): boolean {
  return process.env.NODE_ENV !== 'production' || process.env.ENABLE_SANDBOX === 'true';
}

export function sandboxDisabledResponse(): NextResponse | null {
  if (!isSandboxEnabled()) {
    return NextResponse.json({ error: 'Not Found' }, { status: 404 });
  }
  return null;
}
