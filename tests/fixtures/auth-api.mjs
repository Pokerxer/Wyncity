import { randomUUID } from 'node:crypto';
const sessions = new Map(),
  refreshTokens = new Map();
const user = (email) => ({
  _id: 'customer-1',
  tenantId: 'tenant-fixture',
  firstName: 'Ada',
  lastName: 'Obi',
  email,
  phone: '08012345678',
  role: email === 'admin@example.com' ? 'admin' : 'customer',
  status: 'active',
  isEmailVerified: email !== 'new@example.com',
  passwordHash: 'secret-hash',
});
const tokens = (profile) => {
  const token = 'access-token-' + randomUUID(),
    refreshToken = 'refresh-token-' + randomUUID();
  sessions.set(token, profile);
  refreshTokens.set(refreshToken, profile);
  return { user: profile, token, refreshToken };
};
export async function authFixture(request, response, url) {
  if (url.pathname === '/test/auth') {
    sessions.clear();
    if (url.searchParams.has('revoke')) refreshTokens.clear();
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ success: true }));
    return true;
  }
  if (!url.pathname.startsWith('/api/integrations/v1/customers/')) return false;
  let raw = '';
  for await (const chunk of request) raw += chunk;
  const body = raw ? JSON.parse(raw) : {};
  const send = (data, status = 200, message = '') => {
    response.writeHead(status, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ success: status < 400, data, message }));
  };
  const action = url.pathname.slice('/api/integrations/v1/customers/'.length);
  const current = sessions.get(request.headers['x-customer-token']);
  if (action === 'login' || action === 'register') {
    if (request.headers.authorization !== 'Bearer banner-test-key') {
      send(null, 403, 'A private store key is required');
      return true;
    }
    if (body.password !== 'Bottle123!') {
      send(null, 400, 'Invalid email or password');
      return true;
    }
    if (body.email === 'mfa@example.com') {
      send({
        mfaRequired: true,
        pendingMfaToken: 'fixture-mfa',
        tenantId: 'tenant-fixture',
      });
      return true;
    }
    const result = tokens(user(body.email));
    if (body.email === 'expired@example.com') sessions.delete(result.token);
    send(
      action === 'register'
        ? { ...result, requiresEmailVerification: true }
        : result,
    );
    return true;
  }
  if (action === 'mfa/verify') {
    if (body.code !== '123456' || body.pendingMfaToken !== 'fixture-mfa')
      send(null, 401, 'Invalid authentication code');
    else send(tokens(user('mfa@example.com')));
    return true;
  }
  if (action === 'me') {
    current ? send(current) : send(null, 401, 'Please sign in');
    return true;
  }
  if (action === 'refresh-token') {
    const profile = refreshTokens.get(body.refreshToken);
    refreshTokens.delete(body.refreshToken);
    if (profile) {
      const result = tokens(profile);
      send({ token: result.token, refreshToken: result.refreshToken });
    } else send(null, 401, 'Session expired');
    return true;
  }
  if (action === 'logout') {
    sessions.delete(request.headers['x-customer-token']);
    refreshTokens.delete(body.refreshToken);
    send({});
    return true;
  }
  if (action === 'verify-email') {
    if (body.code !== '123456') send(null, 400, 'Invalid verification code');
    else {
      for (const profile of sessions.values())
        if (profile.email === body.email) profile.isEmailVerified = true;
      send({});
    }
    return true;
  }
  if (action === 'forgot-password' || action === 'resend-verification') {
    send({});
    return true;
  }
  if (action.startsWith('reset-password/')) {
    if (action === 'reset-password/fixture-reset') send({});
    else send(null, 400, 'Reset link expired');
    return true;
  }
  send(null, 404, 'Not found');
  return true;
}
