import { test, expect } from '@playwright/test';
const id = (n: number) => String(n).padStart(24, '0');
const controls = 'http://127.0.0.1:3004/test/controls';
test.afterEach(async ({ request }) => { await request.get(`${controls}?reset=1`); });

test('product skeleton gives way to purchase controls before related catalogue finishes', async ({ page, request }) => {
  await request.get(`${controls}?detailDelay=700&catalogueDelay=1800`);
  await page.setExtraHTTPHeaders({ 'cache-control': 'no-cache' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/product/${id(20)}`, { waitUntil: 'commit' });
  const loading = page.locator('.product-loading');
  await expect(loading).toBeVisible();
  await expect(loading).toHaveAttribute('aria-busy', 'true');
  await expect(loading).toHaveAttribute('role', 'status');
  await expect(page.getByRole('heading', { name: 'Live Bottle 20', exact: true })).toBeVisible();
  await expect(loading).toHaveCount(0);
  await expect(page.locator('.related-loading')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add Live Bottle 20 to cart' })).toBeEnabled();
  await expect(page.locator('.detail-related-track:visible .product-card')).toHaveCount(8, { timeout: 15000 });
  await expect(page.locator('.related-loading')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('related catalogue is advisory cached while all displayed prices remain fresh', async ({ page, request }) => {
  await page.goto(`/product/${id(24)}`);
  await expect(page.locator('.detail-related-track:visible .product-card')).toHaveCount(8);
  const before = await (await request.get(controls)).json();
  await request.get(`${controls}?priceDelta=100`);
  await page.goto(`/product/${id(25)}`);
  await expect(page.locator('.detail-related-track:visible .product-card')).toHaveCount(8);
  const after = await (await request.get(controls)).json();
  expect(after.listRequests).toBe(before.listRequests);
  expect(after.detailRequests).toBeGreaterThan(before.detailRequests);
  await expect(page.locator('.detail-price:visible')).toHaveText('₦3,500.00');
  const rose = page.locator('.detail-related-track:visible .product-card').filter({ has: page.getByRole('heading', { name: 'Château Rosé', exact: true }) });
  await expect(rose.locator('.product-price')).toHaveText('₦1,100.00');
});

for (const mode of ['failDetail', 'malformedDetail']) {
  test(`product boundary retries a ${mode} response without demo fallback`, async ({ page, request }) => {
    await request.get(`${controls}?${mode}=1`);
    await page.goto(`/product/${id(23)}`);
    await expect(page.getByRole('heading', { name: "We couldn't load this bottle." })).toBeVisible();
    await expect(page.getByRole('link', { name: '← Back to shop' })).toBeVisible();
    await expect(page.getByText(/Design preview/)).toHaveCount(0);
    await request.get(`${controls}?reset=1`);
    await page.getByRole('button', { name: 'Try again', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Live Bottle 23', exact: true })).toBeVisible();
  });
}

test('a missing bottle stays a not-found page', async ({ page }) => {
  await page.goto('/product/missing-bottle');
  await expect(page.getByRole('heading', { name: /This page is not in our collection/ })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Try again' })).toHaveCount(0);
});

test('the authoritative bottle timeout reaches the retry boundary', async ({ page, request }) => {
  test.setTimeout(45000);
  await request.get(`${controls}?detailDelay=21000`);
  await page.goto(`/product/${id(22)}`, { waitUntil: 'commit' });
  await expect(page.locator('.product-loading')).toBeVisible();
  await expect(page.getByRole('heading', { name: "We couldn't load this bottle." })).toBeVisible({ timeout: 25000 });
  await expect(page.getByRole('button', { name: 'Try again', exact: true })).toBeEnabled();
});
