import { test, expect, type Page } from '@playwright/test';
const controls = 'http://127.0.0.1:3004/test/checkout';
async function cart(page: Page) {
  await page.goto('/product/000000000000000000000026');
  await page
    .getByRole('button', { name: 'Add Live Bottle 26 to cart' })
    .click();
  await page.goto('/checkout');
  await expect(
    page.getByRole('heading', { name: 'Your cart', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Update total' }),
  ).toBeEnabled();
}
async function details(page: Page) {
  for (const [name, value] of [
    ['First name', 'Ada'],
    ['Last name', 'Obi'],
    ['Email', 'ada@example.com'],
    ['Phone', '08012345678'],
  ])
    await page.getByLabel(name, { exact: true }).fill(value);
  await page.getByLabel('I confirm I am 18 or over.').check();
}
async function quote(page: Page) {
  await page.getByRole('button', { name: 'Update total' }).click();
  await expect(
    page.getByText('Confirmed total', { exact: true }),
  ).toBeVisible();
}
test.beforeEach(async ({ request, page }) => {
  const login = await page.request.post('/api/auth/sign-in', {
    headers: { Origin: 'http://localhost:3005' },
    data: { email: 'ada@example.com', password: 'Bottle123!' },
  });
  expect(login.status()).toBe(200);
  await request.get(controls + '?reset=1');
});
test('signed-in checkout confirms a tenant quote, opens hosted payment and preserves later bottles once paid', async ({
  page,
}) => {
  await cart(page);
  await details(page);
  await quote(page);
  await page.route('https://checkout.paystack.com/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<h1>Fixture payment</h1>',
    }),
  );
  await page.getByRole('button', { name: /Continue to Paystack/ }).click();
  await expect(page).toHaveURL(/checkout.paystack.com/);
  await page.goto('/checkout');
  await page.getByRole('button', { name: 'Increase Live Bottle 26' }).click();
  await page.request.get(controls + '?state=paid');
  await page.goto('/checkout/return');
  await expect(
    page.getByRole('heading', { name: 'Here’s to a good choice.' }),
  ).toBeVisible();
  await page.goto('/checkout');
  await expect(
    page.locator('main').getByLabel('Quantity for Live Bottle 26'),
  ).toHaveText('1');
  await page.goto('/checkout/return');
  await expect(
    page.getByRole('heading', { name: 'Here’s to a good choice.' }),
  ).toBeVisible();
  await page.goto('/checkout');
  await expect(
    page.locator('main').getByLabel('Quantity for Live Bottle 26'),
  ).toHaveText('1');
  expect((await (await page.request.get(controls)).json()).created).toBe(1);
});
test('delivery edits invalidate totals, contact is optional for quotes, and checkout fits small screens', async ({
  page,
}) => {
  await cart(page);
  await expect(page.getByLabel('Email', { exact: true })).toHaveValue('ada@example.com');
  // A customer session is required, but quote inputs still allow missing contact details.
  await page.getByLabel('Email', { exact: true }).fill('');
  await page.getByLabel('I confirm I am 18 or over.').check();
  await page.getByRole('radio', { name: /Delivery/ }).check();
  await page.getByLabel('Street address').fill('12 City Road');
  await page.getByLabel('City', { exact: true }).fill('Abuja');
  await page.getByRole('combobox', { name: 'State', exact: true }).fill('FCT');
  await page.getByRole('option', { name: 'FCT · Abuja', exact: true }).click();
  await quote(page);
  await expect(page.getByLabel('Email', { exact: true })).toHaveValue('');
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: 'test-results/checkout-desktop.png',
    fullPage: true,
  });
  await page.getByLabel('Street address').fill('14 City Road');
  await expect(
    page.getByText('Estimated total', { exact: true }),
  ).toBeVisible();
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({
    path: 'test-results/checkout-mobile.png',
    fullPage: true,
  });
});
test('pending retries reuse one order, changed attempts are blocked and cancellation preserves the cart', async ({
  page,
}) => {
  await page.request.get(controls + '?state=uncertain');
  await cart(page);
  await details(page);
  await quote(page);
  await page.getByRole('button', { name: /Continue to Paystack/ }).click();
  await expect(
    page.getByText('Payment setup is pending.', { exact: false }),
  ).toBeVisible();
  await page.getByRole('button', { name: /Continue to Paystack/ }).click();
  await expect(
    page.getByText('Payment setup is pending.', { exact: false }),
  ).toBeVisible();
  expect((await (await page.request.get(controls)).json()).created).toBe(1);
  await page.getByLabel('First name', { exact: true }).fill('Grace');
  await quote(page);
  await page.getByRole('button', { name: /Continue to Paystack/ }).click();
  await expect(
    page.getByText('You have an outstanding checkout.', { exact: false }),
  ).toBeVisible();
  await page.goto('/checkout/return');
  await page.getByRole('button', { name: 'Cancel abandoned checkout' }).click();
  await expect(
    page.getByRole('heading', { name: 'Your checkout is cancelled.' }),
  ).toBeVisible();
  await page.getByRole('link', { name: /Return to your cart/ }).click();
  await expect(
    page.locator('main').getByLabel('Quantity for Live Bottle 26'),
  ).toHaveText('1');
});
test('malformed quotes fail closed and forged return query parameters cannot confirm payment', async ({
  page,
}) => {
  await cart(page);
  await details(page);
  await page.request.get(controls + '?malformed=1');
  await page.getByRole('button', { name: 'Update total' }).click();
  await expect(
    page.getByText('The store could not confirm this total.', { exact: false }),
  ).toBeVisible();
  await expect(page.getByText('Confirmed total', { exact: true })).toHaveCount(
    0,
  );
  await page.goto('/checkout/return?status=paid&reference=forged');
  await expect(
    page.getByRole('heading', { name: 'No checkout to check yet.' }),
  ).toBeVisible();
});
test('an in-flight quote cannot overwrite a cart changed from another tab', async ({
  page,
  context,
}) => {
  await cart(page);
  await details(page);
  await page.request.get(controls + '?delay=5000');
  const other = await context.newPage();
  await other.goto('/checkout');
  await expect(other.getByRole('button', { name: 'Increase Live Bottle 26' })).toBeEnabled();
  const requested = page.waitForRequest((request) => request.url().endsWith('/api/quote'));
  await page.getByRole('button', { name: 'Update total' }).click();
  await requested;
  await other.getByRole('button', { name: 'Increase Live Bottle 26' }).click();
  await expect(
    page.locator('main').getByLabel('Quantity for Live Bottle 26'),
  ).toHaveText('2');
  await expect(
    page.getByText('Your checkout changed.', { exact: false }),
  ).toBeVisible();
  await expect(page.getByText('Confirmed total', { exact: true })).toHaveCount(
    0,
  );
});

test('a changed store price requires review before creating an order', async ({
  page,
}) => {
  await cart(page);
  await details(page);
  await quote(page);
  await page.request.get(controls + '?delta=500');
  await page.getByRole('button', { name: /Continue to Paystack/ }).click();
  await expect(
    page.getByText('Review your confirmed total, then continue to Paystack.', {
      exact: true,
    }),
  ).toBeVisible();
  expect((await (await page.request.get(controls)).json()).created).toBe(0);
  await expect(page.getByLabel('Order summary')).toContainText('₦4,000.00');
});
test('the server protects an outstanding checkout when browser attempt storage is lost', async ({
  page,
}) => {
  await page.request.get(controls + '?state=uncertain');
  await cart(page);
  await details(page);
  await quote(page);
  await page.getByRole('button', { name: /Continue to Paystack/ }).click();
  await expect(
    page.getByText('Payment setup is pending.', { exact: false }),
  ).toBeVisible();
  await page.evaluate(() =>
    localStorage.removeItem('wyn-city-checkout-attempt-v1'),
  );
  await page.getByRole('button', { name: /Continue to Paystack/ }).click();
  await expect(
    page.getByText('You have an outstanding checkout.', { exact: false }),
  ).toBeVisible();
  expect((await (await page.request.get(controls)).json()).created).toBe(1);
  await page.request.get(controls + '?state=ready');
  await page.goto('/checkout/return');
  await expect(
    page.getByRole('link', { name: 'Resume Paystack payment ↗' }),
  ).toHaveAttribute('href', 'https://checkout.paystack.com/fixture-payment');
});

test('REST quote accepts sorted multi-product responses for a reversed cart', async ({
  page,
}) => {
  await page.goto('/checkout');
  const items = [
    {
      subProductId: '000000000000000000000026',
      sizeId: 'a'.repeat(24),
      quantity: 1,
    },
    {
      subProductId: '000000000000000000000025',
      sizeId: 'b'.repeat(24),
      quantity: 2,
    },
  ];
  const response = await page.request.post('/api/quote', {
    headers: { Origin: 'http://localhost:3005' },
    data: { items, shippingMethod: 'pickup', ageVerified: true },
  });
  expect(response.status()).toBe(200);
  const quote = await response.json();
  expect(
    quote.items.map((item: { subProductId: string }) => item.subProductId),
  ).toEqual([items[1].subProductId, items[0].subProductId]);
  expect(quote.total).toBe(10500);
});
