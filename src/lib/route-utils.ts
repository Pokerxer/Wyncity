import 'server-only';
import { randomBytes } from 'node:crypto';
import { NextResponse } from 'next/server';
import { ApiError } from './drinks';
import { sameOrigin } from './request';
const developmentSecret = randomBytes(32).toString('hex');
export function sessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (secret && secret.length >= 32) return secret;
  if (process.env.NODE_ENV !== 'production') return developmentSecret;
  throw new ApiError('Store sessions have not been configured.', 503);
}
export function siteOrigin() {
  const site =
    process.env.SITE_URL ||
    (process.env.NODE_ENV !== 'production' ? 'http://localhost:3002' : '');
  if (!site) throw new ApiError('Website origin has not been configured.', 503);
  const url = new URL(site);
  if (process.env.NODE_ENV === 'production' && url.protocol !== 'https:')
    throw new ApiError('Website origin must use HTTPS.', 503);
  return url.origin;
}
export function guard(request: Request) {
  if (!sameOrigin(request, siteOrigin()))
    throw new ApiError('Request origin is not allowed.', 403);
}
export const json = (data: unknown, status = 200) =>
  NextResponse.json(data, {
    status,
    headers: { 'Cache-Control': 'private, no-store' },
  });
export const failure = (error: unknown) =>
  json(
    {
      message:
        error instanceof ApiError
          ? error.message
          : 'Unable to process this request.',
    },
    error instanceof ApiError ? error.status : 400,
  );
export async function readBody(request: Request) {
  if (Number(request.headers.get('content-length')) > 32768)
    throw new ApiError('Request is too large.', 413);
  const raw = await request.text();
  if (raw.length > 32768) throw new ApiError('Request is too large.', 413);
  return JSON.parse(raw);
}
