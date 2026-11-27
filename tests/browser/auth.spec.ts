import { test, expect } from '@playwright/test';
async function signIn(
  page: import('@playwright/test').Page,
  email = 'ada@example.com',
) {
  await page.getByLabel('Email address', { exact: true }).fill(email);
  await page.getByLabel('Password', { exact: true }).fill('Bottle123!');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
}
test('sign-in handles bad credentials, persists a private session, returns to shop and signs out', async ({
  page,
  context,
}) => {
  await page.goto('/sign-in?next=/shop');
  await page
    .getByLabel('Email address', { exact: true })
    .fill('ada@example.com');
  await page.getByLabel('Password', { exact: true }).fill('incorrect');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await expect(page.locator('main').getByRole('alert')).toContainText(
    'Invalid email or password',
  );
  await signIn(page);
  await expect.poll(() => new URL(page.url()).pathname).toBe('/shop');
  const cookie = (await context.cookies()).find(
    (c) => c.name === 'wyn_customer',
  );
  expect(cookie?.httpOnly).toBe(true);
  expect(cookie?.sameSite).toBe('Lax');
  const response = await page.request.get('/api/auth/session');
  expect(response.headers()['cache-control']).toBe('private, no-store');
  const json = await response.json();
  expect(json.customer.email).toBe('ada@example.com');
  expect(JSON.stringify(json)).not.toMatch(
    /access-token|refresh-token|passwordHash/,
  );
  await page.goto('/account');
  await expect(
    page.getByRole('heading', { name: 'Hello, Ada.' }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText('ada@example.com', { exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect(page).toHaveURL(/\/sign-in$/);
  expect((await page.request.get('/api/auth/session')).status()).toBe(401);
});
test('signup checks password confirmation, verifies email and never grants requested authority', async ({
  page,
}) => {
  await page.goto('/sign-up');
  await page.getByLabel('First name', { exact: true }).fill('Ada');
  await page.getByLabel('Last name', { exact: true }).fill('Obi');
  await page
    .getByLabel('Email address', { exact: true })
    .fill('new@example.com');
  await page.getByLabel('Password', { exact: true }).fill('Bottle123!');
  await page.getByLabel('Confirm password', { exact: true }).fill('wrong');
  await page
    .getByRole('button', { name: 'Create account', exact: true })
    .click();
  await expect(page.locator('main').getByRole('alert')).toContainText(
    'Passwords do not match',
  );
  await page.getByLabel('Confirm password', { exact: true }).fill('Bottle123!');
  await page
    .getByRole('button', { name: 'Create account', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Check your inbox.' }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Send another code', exact: true })
    .click();
  await expect(page.locator('main').getByRole('status')).toContainText('code');
  await page.getByLabel('Verification code', { exact: true }).fill('000000');
  await page.getByRole('button', { name: 'Verify email', exact: true }).click();
  await expect(page.locator('main').getByRole('alert')).toContainText(
    'Invalid',
  );
  await page.getByLabel('Verification code', { exact: true }).fill('123456');
  await page.getByRole('button', { name: 'Verify email', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Hello, Ada.' }),
  ).toBeVisible();
  await expect(page.getByText('Email verified', { exact: true })).toBeVisible();
  const rejected = await page.request.post('/api/auth/sign-up', {
    headers: { Origin: new URL(page.url()).origin },
    data: {
      email: 'x@example.com',
      password: 'Bottle123!',
      confirmPassword: 'Bottle123!',
      firstName: 'X',
      lastName: 'Y',
      role: 'admin',
    },
  });
  expect(rejected.status()).toBe(400);
});
test('recovery, new-password validation and origin guards work without exposing whether accounts exist', async ({
  page,
}) => {
  await page.goto('/forgot-password');
  await page
    .getByLabel('Email address', { exact: true })
    .fill('missing@example.com');
  await page
    .getByRole('button', { name: 'Send reset link', exact: true })
    .click();
  await expect(page.locator('main').getByRole('status')).toContainText(
    'If an account',
  );
  await page.goto('/reset-password?token=fixture-reset');
  await page.getByLabel('New password', { exact: true }).fill('Bottle456!');
  await page.getByLabel('Confirm password', { exact: true }).fill('Bottle456!');
  await page
    .getByRole('button', { name: 'Save new password', exact: true })
    .click();
  await expect(page).toHaveURL(/\/sign-in\?reset=1$/);
  await expect(page.locator('main').getByRole('status')).toContainText(
    'Password updated',
  );
  const rejected = await page.request.post('/api/auth/sign-in', {
    headers: { Origin: 'https://evil.test' },
    data: { email: 'ada@example.com', password: 'Bottle123!' },
  });
  expect(rejected.status()).toBe(403);
});
test('staff accounts are refused, MFA challenges honored and expired access tokens refreshed', async ({
  page,
}) => {
  await page.goto('/sign-in?next=https://evil.test');
  await signIn(page, 'admin@example.com');
  await expect(page.locator('main').getByRole('alert')).toContainText(
    'customer account',
  );
  await signIn(page, 'mfa@example.com');
  await expect(
    page.getByLabel('Authentication code', { exact: true }),
  ).toBeVisible();
  expect((await page.request.get('/api/auth/session')).status()).toBe(401);
  await page.getByLabel('Authentication code', { exact: true }).fill('123456');
  await page
    .getByRole('button', { name: 'Verify and sign in', exact: true })
    .click();
  await expect(page).toHaveURL(/\/account$/);
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await signIn(page, 'expired@example.com');
  await expect(
    page.getByRole('heading', { name: 'Hello, Ada.' }),
  ).toBeVisible();
});
test('account pages are usable at small widths with password visibility and navigation', async ({
  page,
}) => {
  await page.goto('/sign-in');
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page
    .getByRole('button', { name: 'Show password', exact: true })
    .click();
  await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute(
    'type',
    'text',
  );
  await page
    .getByRole('link', { name: 'Create an account', exact: true })
    .click();
  await expect(
    page.getByRole('heading', { name: 'Make yourself at home.' }),
  ).toBeVisible();
  await page.screenshot({
    path: 'test-results/auth-sign-up-mobile.png',
    fullPage: true,
  });
});

test('signed-in checkout fills customer details and requires login again after sign-out', async ({
  page,
}) => {
  await page.goto('/sign-in');
  await signIn(page);
  await expect(
    page.getByRole('heading', { name: 'Hello, Ada.' }),
  ).toBeVisible();
  await page.goto('/product/000000000000000000000003');
  await page
    .getByRole('button', { name: 'Add Live Bottle 03 to cart' })
    .click();
  await page.goto('/checkout');
  await expect(page.getByLabel('First name', { exact: true })).toHaveValue(
    'Ada',
  );
  await expect(page.getByLabel('Email', { exact: true })).toHaveValue(
    'ada@example.com',
  );
  await expect(page.getByLabel('Phone', { exact: true })).toHaveValue(
    '08012345678',
  );
  await page.getByLabel('First name', { exact: true }).fill('Ada-Marie');
  await page.request.get('/api/auth/session');
  await expect(page.getByLabel('First name', { exact: true })).toHaveValue(
    'Ada-Marie',
  );
  await page.goto('/account');
  await page.getByRole('button', { name: 'Sign out', exact: true }).click();
  await expect.poll(() => new URL(page.url()).pathname).toBe('/sign-in');
  await page.goto('/checkout');
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fcheckout$/);
  await expect(page.getByRole('button', { name: /Continue to Paystack/ })).toHaveCount(0);
});


test('checkout authentication redirects guests and rejects direct checkout API access', async ({ page }) => {
  for (const destination of ['/checkout', '/checkout/return']) {
    await page.goto(destination);
    await expect(page).toHaveURL(new RegExp('/sign-in\\?next=' + encodeURIComponent(destination)));
    await expect(page.getByRole('heading', { name: 'Your cart', exact: true })).toHaveCount(0);
  }
  for (const path of ['/api/quote', '/api/checkout']) {
    const response = await page.request.post(path, {
      headers: { Origin: 'http://localhost:3005' }, data: {},
    });
    expect(response.status()).toBe(401);
  }
  expect((await page.request.get('/api/checkout/status')).status()).toBe(401);
});

test('checkout authentication returns a signed-in tenant customer to the preserved cart', async ({ page }) => {
  await page.goto('/product/000000000000000000000026');
  await page.getByRole('button', { name: 'Add Live Bottle 26 to cart' }).click();
  await page.goto('/checkout');
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fcheckout$/);
  await signIn(page);
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.getByRole('heading', { name: 'Your cart', exact: true })).toBeVisible();
  await expect(page.locator('main').getByLabel('Quantity for Live Bottle 26')).toHaveText('1');
  await page.request.post('/api/auth/sign-out', {
    headers: { Origin: 'http://localhost:3005' }, data: {},
  });
  await page.reload();
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fcheckout$/);
});


test('checkout authentication refreshes expired access and refuses revoked or forged sessions', async ({ page, context }) => {
  const login = await page.request.post('/api/auth/sign-in', {
    headers: { Origin: 'http://localhost:3005' },
    data: { email: 'ada@example.com', password: 'Bottle123!' },
  });
  expect(login.status()).toBe(200);
  await page.request.get('http://127.0.0.1:3004/test/auth?expire=1');
  await page.goto('/checkout');
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.getByRole('heading', { name: 'Your cart is waiting for a good bottle.' })).toBeVisible();
  expect((await page.request.get('/api/auth/session')).status()).toBe(200);
  await page.request.get('http://127.0.0.1:3004/test/auth?revoke=1');
  await page.reload();
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fcheckout$/);
  await context.addCookies([{ name: 'wyn_customer', value: 'forged-session', url: 'http://localhost:3005', httpOnly: true }]);
  await page.goto('/checkout');
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fcheckout$/);
});


test('checkout authentication requires completion of the customer MFA challenge', async ({ page }) => {
  const pending = await page.request.post('/api/auth/sign-in', {
    headers: { Origin: 'http://localhost:3005' },
    data: { email: 'mfa@example.com', password: 'Bottle123!' },
  });
  expect((await pending.json()).requiresMfa).toBe(true);
  await page.goto('/checkout');
  await expect(page).toHaveURL(/\/sign-in\?next=%2Fcheckout$/);
  const quote = await page.request.post('/api/quote', {
    headers: { Origin: 'http://localhost:3005' }, data: {},
  });
  expect(quote.status()).toBe(401);
});
