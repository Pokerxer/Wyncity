import test from 'node:test';
import assert from 'node:assert/strict';
import {
  authInput,
  publicCustomer,
  safeReturn,
} from '../src/lib/auth-contract';
import { sealSession, openSession } from '../src/lib/auth-session';
const secret = 'a'.repeat(40);
test('customer session keeps tokens encrypted and rejects tampering, wrong secrets and expiry', () => {
  const tokens = {
    tenantId: 'tenant-a',
    token: 'private-access-token',
    refreshToken: 'private-refresh-token',
  };
  const cookie = sealSession(tokens, secret, 100);
  assert.deepEqual(openSession(cookie, secret, 101), tokens);
  assert.equal(cookie.includes(tokens.token), false);
  assert.equal(openSession(cookie.slice(0, -4) + 'abcd', secret, 101), null);
  assert.equal(openSession(cookie, 'b'.repeat(40), 101), null);
  assert.equal(openSession(cookie, secret, 100 + 86400 * 30), null);
});
test('account redirects only allow same-site relative destinations', () => {
  for (const path of [
    'https://evil.test',
    '//evil.test',
    '/\\evil.test',
    '/sign-in',
    '/api/auth/sign-out',
    '/shop%0d%0aX:bad',
  ])
    assert.equal(safeReturn(path), '/account');
  assert.equal(
    safeReturn('/shop?q=wine#collection'),
    '/shop?q=wine#collection',
  );
});
test('registration strips no authority: privileged fields are rejected and valid values normalized', () => {
  const body = {
    firstName: ' Ada ',
    lastName: ' Obi ',
    email: ' ADA@EXAMPLE.COM ',
    password: 'Bottle123!',
    confirmPassword: 'Bottle123!',
  };
  assert.deepEqual(authInput('sign-up', body), {
    firstName: 'Ada',
    lastName: 'Obi',
    email: 'ada@example.com',
    password: 'Bottle123!',
  });
  assert.throws(() => authInput('sign-up', { ...body, role: 'admin' }));
  assert.throws(() => authInput('sign-up', { ...body, tenant: 'other' }));
  assert.throws(() =>
    authInput('sign-up', { ...body, confirmPassword: 'wrong' }),
  );
  assert.throws(() =>
    authInput('sign-up', {
      ...body,
      password: 'weak',
      confirmPassword: 'weak',
    }),
  );
});
test('public customer profile omits tokens and admin metadata and refuses staff accounts', () => {
  const profile = publicCustomer({
    _id: '1',
    firstName: 'Ada',
    lastName: 'Obi',
    email: 'ada@example.com',
    phone: '08012345678',
    role: 'customer',
    isEmailVerified: false,
    passwordHash: 'hash',
    tenant: 'private',
    permissions: ['all'],
  });
  assert.deepEqual(profile, {
    id: '1',
    firstName: 'Ada',
    lastName: 'Obi',
    email: 'ada@example.com',
    phone: '08012345678',
    isEmailVerified: false,
  });
  assert.throws(() =>
    publicCustomer({
      _id: '2',
      role: 'super_admin',
      email: 'admin@example.com',
    }),
  );
});
test('recovery and verification accept only specific fields and well-formed values', () => {
  assert.deepEqual(
    authInput('verify-email', { email: 'ADA@example.com', code: '123456' }),
    { email: 'ada@example.com', code: '123456' },
  );
  assert.throws(() => authInput('verify-email', { email: 'bad', code: '123' }));
  assert.throws(() =>
    authInput('sign-in', {
      email: 'ada@example.com',
      password: 'x',
      returnUrl: 'https://evil.test',
    }),
  );
  assert.throws(() => authInput('unknown', {}));
});
test('customer cookies are bound to the private store key and require tenant identity', () => {
  const oldKey = process.env.DRINKSHARBOUR_API_KEY;
  process.env.DRINKSHARBOUR_API_KEY = 'tenant-a-key';
  const value = {
    token: 'access',
    refreshToken: 'refresh',
    tenantId: 'tenant-a',
  };
  const sealed = sealSession(value, secret, 100);
  assert.equal(openSession(sealed, secret, 101)?.tenantId, 'tenant-a');
  process.env.DRINKSHARBOUR_API_KEY = 'tenant-b-key';
  assert.equal(openSession(sealed, secret, 101), null);
  process.env.DRINKSHARBOUR_API_KEY = 'tenant-a-key';
  const legacy = sealSession(
    { token: 'legacy', refreshToken: 'shared' },
    secret,
    100,
  );
  assert.equal(openSession(legacy, secret, 101), null);
  if (oldKey === undefined) delete process.env.DRINKSHARBOUR_API_KEY;
  else process.env.DRINKSHARBOUR_API_KEY = oldKey;
});
