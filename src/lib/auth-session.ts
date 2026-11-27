import {
  createCipheriv,
  createDecipheriv,
  createHash,
  randomBytes,
} from 'node:crypto';
export type CustomerSession = {
  tenantId?: string;
  token: string;
  refreshToken: string;
  pendingMfaToken?: string;
};
export const SESSION_TTL = 86400 * 30;
const key = (secret: string) =>
  createHash('sha256')
    .update(
      'wyn-city-tenant-customer:' +
        secret +
        ':' +
        (process.env.DRINKSHARBOUR_API_KEY || ''),
    )
    .digest();
export function sealSession(
  value: CustomerSession,
  secret: string,
  now = Math.floor(Date.now() / 1000),
) {
  const iv = randomBytes(12),
    cipher = createCipheriv('aes-256-gcm', key(secret), iv);
  const bytes = Buffer.concat([
    cipher.update(
      JSON.stringify({
        ...value,
        exp: now + (value.pendingMfaToken ? 300 : SESSION_TTL),
      }),
      'utf8',
    ),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), bytes]).toString('base64url');
}
export function openSession(
  value: string | undefined,
  secret: string,
  now = Math.floor(Date.now() / 1000),
): CustomerSession | null {
  if (!value || value.length > 4000) return null;
  try {
    const raw = Buffer.from(value, 'base64url');
    const decipher = createDecipheriv(
      'aes-256-gcm',
      key(secret),
      raw.subarray(0, 12),
    );
    decipher.setAuthTag(raw.subarray(12, 28));
    const data = JSON.parse(
      Buffer.concat([
        decipher.update(raw.subarray(28)),
        decipher.final(),
      ]).toString(),
    );
    if (
      typeof data.tenantId !== 'string' ||
      !data.tenantId ||
      typeof data.token !== 'string' ||
      typeof data.refreshToken !== 'string' ||
      !Number.isFinite(data.exp) ||
      data.exp <= now
    )
      return null;
    return {
      tenantId: data.tenantId,
      token: data.token,
      refreshToken: data.refreshToken,
      ...(typeof data.pendingMfaToken === 'string'
        ? { pendingMfaToken: data.pendingMfaToken }
        : {}),
    };
  } catch {
    return null;
  }
}
