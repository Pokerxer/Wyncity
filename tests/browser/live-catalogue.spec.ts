import { test, expect } from '@playwright/test';
import { searchBottles } from './search-helper';

test('homepage hides products whose images cannot load instead of displaying image placeholders', async ({ page }) => {
  await page.route('**/bottle.svg', route => route.abort());
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Explore the collection', exact: true })).toBeVisible();
  await expect(page.locator('#home-collection .product-card')).toHaveCount(0);
  await expect(page.locator('#home-collection .product-image-placeholder')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Shop by drink type' })).toBeVisible();
});

test('homepage sections use live categories and products, preserve responsive cards and recover from catalogue failure', async ({ page, request }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  const products = page.locator('#home-collection .product-card');
  await expect(products).toHaveCount(10);
  await expect(products.first().getByRole('heading')).toHaveText('Château Rosé');
  await expect(products.getByRole('heading', { name: 'Unavailable Spirit', exact: true })).toHaveCount(0);
  const categories = page.getByRole('region', { name: 'Shop by drink type' });
  await expect(categories.getByRole('link', { name: /Wine/ })).toHaveAttribute('href', '/shop?type=wine#collection');
  await expect(categories.getByText('25 products')).toBeVisible();
  const categoryImage = categories.locator('.ui-home-category img').first();
  await categoryImage.scrollIntoViewIfNeeded();
  await expect(categoryImage).toHaveAttribute('data-loaded', 'true');
  await expect(categoryImage).toHaveCSS('object-fit', 'contain');
  await expect(categories.locator('.ui-home-category')).toHaveCount(2);
  const grid = page.locator('.ui-home-products .ui-home-product-grid');
  expect(await grid.evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)).toBe(5);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await grid.evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)).toBe(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const frame = await categories.locator('.ui-home-category-art').first().boundingBox();
    const image = await categoryImage.boundingBox();
    expect(frame && image && image.width <= frame.width && image.height <= frame.height).toBeTruthy();
  }
  await page.locator('summary').filter({ hasText: 'How do I choose a bottle size?' }).click();
  await expect(page.getByText(/Open a product to see its available sizes/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Chat on WhatsApp' })).toHaveAttribute('href', /https:\/\/wa.me\/2348000000000/);
  await page.screenshot({ path: 'test-results/homepage-mobile.png', fullPage: true, caret: 'initial' });
  await categories.getByRole('link', { name: /Wine/ }).click();
  await expect.poll(() => new URL(page.url()).searchParams.get('type')).toBe('wine');
  await request.get('http://127.0.0.1:3004/test/fail-products?enabled=1');
  try {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'The collection is temporarily unavailable' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Featured collection' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'A few helpful answers' })).toBeVisible();
    await expect(page.locator('.product-card')).toHaveCount(0);
  } finally { await request.get('http://127.0.0.1:3004/test/fail-products?enabled=0'); }
});

test('search metadata reuses the advisory cache and excludes price and stock authority', async ({ request }) => {
  const endpoint = '/api/search-index';
  const first = await request.get(endpoint);
  expect(first.status()).toBe(200);
  expect(first.headers()['cache-control']).toBe('private, max-age=60');
  const index = await first.json();
  expect(index.products[0]).toMatchObject({ name: 'Château Rosé', origin: 'France', sizes: ['50cl', '75cl'] });
  expect(index.products[0]).not.toHaveProperty('sellingPrice');
  expect(index.products[0]).not.toHaveProperty('availableStock');
  const controls = 'http://127.0.0.1:3004/test/controls';
  const before = await (await request.get(controls)).json();
  expect((await request.get(endpoint)).status()).toBe(200);
  const after = await (await request.get(controls)).json();
  expect(after.listRequests).toBe(before.listRequests);
});

test('search suggestions recover from failure, show previews and support clear and keyboard selection on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/shop');
  let fail = true;
  await page.route('**/api/search-index', async route => {
    if (fail) return route.fulfill({ status: 503, json: { message: 'Unavailable' } });
    return route.continue();
  });
  const opener = page.getByRole('button', { name: 'Open search', exact: true });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'Search the collection' });
  await expect(dialog.getByText('Suggestions are unavailable. You can still search the collection.')).toBeVisible();
  fail = false;
  await dialog.getByRole('button', { name: 'Retry suggestions' }).click();
  await expect(dialog.getByRole('button', { name: 'Wine', exact: false })).toBeVisible();
  const input = dialog.getByRole('searchbox');
  await input.fill('france rose');
  await expect(dialog.getByRole('option')).toHaveCount(1);
  await expect(dialog.getByRole('option').getByText('Château Rosé')).toBeVisible();
  await expect(dialog.getByRole('option').locator('img')).toBeVisible();
  await input.fill('nothing-matches');
  await expect(dialog.getByText(/No suggestions for/)).toBeVisible();
  await dialog.getByRole('button', { name: 'Clear search', exact: true }).click();
  await expect(input).toBeFocused();
  await input.fill('chateau');
  await input.press('ArrowDown');
  await expect(dialog.getByRole('option')).toHaveAttribute('aria-selected', 'true');
  expect(await dialog.evaluate(node => node.scrollWidth <= node.clientWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/search-modal-mobile.png', caret: 'initial' });
  await input.press('Enter');
  await expect(dialog).not.toBeVisible();
  await expect.poll(() => new URL(page.url()).searchParams.get('q')).toBe('Château Rosé');
  await opener.click();
  await dialog.getByRole('button', { name: 'Clear search', exact: true }).click();
  await expect(dialog.getByRole('option', { name: /Château Rosé/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
});

test('cart checks fetch only requested products and stay fresh when the catalogue is unavailable', async ({ request }) => {
  const controls = 'http://127.0.0.1:3004/test/controls';
  const id = '000000000000000000000001';
  const before = await (await request.get(controls)).json();
  await request.get('http://127.0.0.1:3004/test/fail-products?enabled=1');
  try {
    const response = await request.get(`/api/cart-state?id=${id}&id=${id}`);
    expect(response.status()).toBe(200);
    expect(response.headers()['cache-control']).toBe('no-store');
    const snapshot = await response.json();
    expect(Object.keys(snapshot)).toEqual([id]);
    expect(snapshot[id].options.find((option: { sizeId: string }) => option.sizeId === 'ready')).toMatchObject({ price: 1000, maximum: 2 });
    expect(snapshot[id].options.find((option: { sizeId: string }) => option.sizeId === 'empty').maximum).toBe(0);
    const after = await (await request.get(controls)).json();
    expect(after.listRequests).toBe(before.listRequests);
    expect(after.detailRequests - before.detailRequests).toBe(1);
    await request.get(`${controls}?priceDelta=100`);
    const fresh = await (await request.get(`/api/cart-state?id=${id}`)).json();
    expect(fresh[id].options.find((option: { sizeId: string }) => option.sizeId === 'ready').price).toBe(1100);
    expect(await (await request.get('/api/cart-state?id=000000000000000000000099')).json()).toEqual({});
    await request.get(`${controls}?failDetail=1`);
    expect((await request.get(`/api/cart-state?id=${id}`)).status()).toBe(503);
  } finally {
    await request.get(`${controls}?reset=1`);
    await request.get('http://127.0.0.1:3004/test/fail-products?enabled=0');
  }
});

test('WhatsApp order button follows size and quantity without sending a message or changing the cart', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/product/000000000000000000000001');
  const button = page.getByRole('link', { name: 'Order from WhatsApp (opens in a new tab)' });
  await expect(button).toBeVisible();
  const add = page.getByRole('button', { name: 'Add Château Rosé to cart' });
  const addBox = await add.boundingBox();
  const whatsappBox = await button.boundingBox();
  expect(whatsappBox!.y).toBeGreaterThan(addBox!.y + addBox!.height);
  await page.getByRole('button', { name: 'Increase purchase quantity' }).click();
  let message = new URL((await button.getAttribute('href'))!).searchParams.get('text')!;
  expect(message).toContain('Size: 75cl\nQuantity: 2');
  expect(message).toContain('Estimated total: ₦2,000.00');
  await page.getByRole('radio', { name: '50cl — Unavailable', exact: true }).check();
  message = new URL((await button.getAttribute('href'))!).searchParams.get('text')!;
  expect(message).toContain('Size: 50cl\nQuantity: 1');
  expect(message).toContain('Please confirm availability.');
  await expect(add).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Cart 0', exact: true })).toBeVisible();
  await expect(button).toHaveAttribute('target', '_blank');
  const alternate = new URL((await page.getByRole('link', { name: 'Try our alternate WhatsApp' }).getAttribute('href'))!);
  expect(alternate.pathname).toBe('/2348000000001');
  expect(alternate.searchParams.get('text')).toBe(message);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('live catalogue covers every API page, filters, sorts and limits additions by variant', async ({ page }) => {
  await page.goto('/shop');
  await expect(page.getByText('Sample products and illustrative prices')).toHaveCount(0);
  await expect(page.locator('.result-count')).toHaveText('Showing 12 of 26 bottles');
  await page.getByRole('button', { name: 'Show more bottles' }).click();
  await expect(page.locator('.product-card')).toHaveCount(24);
  await searchBottles(page, 'live bottle 26 france');
  await expect(page.getByRole('heading', { name: 'Live Bottle 26', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await page.getByLabel('Sort by').selectOption('price-high');
  await expect(page.locator('.product-card').first().getByRole('heading')).toHaveText('Live Bottle 26');
  await searchBottles(page, 'unavailable spirit');
  await expect(page.locator('.product-card .product-price')).toHaveText('₦1,100.00');
  await expect(page.getByRole('button', { name: 'Add Unavailable Spirit to cart' })).toBeDisabled();
  await page.getByLabel('In stock only').check();
  await expect(page.getByText('No bottles match your search.')).toBeVisible();
  await page.getByRole('button', { name: 'View all bottles' }).click();
  await searchBottles(page, 'chateau rose');
  await expect(page.locator('.product-card select')).toHaveCount(0);
  await page.getByRole('link', { name: 'View Château Rosé' }).click();
  await expect(page).toHaveURL(/\/product\//);
  await expect(page.getByRole('radio', { name: '75cl', exact: true })).toBeChecked();
  await page.getByRole('radio', { name: '50cl — Unavailable', exact: true }).check();
  await expect(page.getByRole('button', { name: 'Add Château Rosé to cart' })).toBeDisabled();
  await page.getByRole('radio', { name: '75cl', exact: true }).check();
  const add = page.getByRole('button', { name: 'Add Château Rosé to cart' });
  await add.click(); await add.click();
  await expect(add).toHaveText('Limit reached');
  await expect(add).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Cart 2' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Cart 2' })).toBeVisible();
  await page.getByRole('button', { name: 'Cart 2' }).click();
  await page.request.post('/api/auth/sign-in', { headers: { Origin: 'http://localhost:3005' }, data: { email: 'ada@example.com', password: 'Bottle123!' } });
  await page.getByRole('link', { name: 'Continue to checkout ↗' }).click();
  await expect(page.getByRole('dialog', { name: /Your cart/ })).not.toBeVisible();
  await expect(page.getByRole('heading', { name: 'Your cart', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Increase Château Rosé' })).toBeDisabled();
});

test('live catalogue has mobile layout and never falls back to demo on an API error', async ({ page, request }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/shop');
  await expect(page.getByRole('heading', { name: 'Château Rosé' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('#collection').scrollIntoViewIfNeeded();
  await page.screenshot({ caret: 'initial', path: 'test-results/live-catalogue-mobile.png' });
  await page.locator('.product-card').first().screenshot({ caret: 'initial', path: 'test-results/reference-card-mobile.png' });
  await request.get('http://127.0.0.1:3004/test/fail-products?enabled=1');
  try {
    await page.reload();
    await expect(page.getByRole('heading', { name: 'The shop is temporarily unavailable.' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Carillonade Merlot' })).toHaveCount(0);
  } finally { await request.get('http://127.0.0.1:3004/test/fail-products?enabled=0'); }
});

test('shop cards place cart opposite stock and link to real product details', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/shop');
  const card = page.locator('.product-card').first();
  await expect(card).toBeVisible();
  await expect(card.locator('.card-cart')).toBeVisible();
  await expect(card.locator('.stock-badge')).toBeVisible();
  await expect(card.locator('select')).toHaveCount(0);
  await expect(card.locator('.product-purchase')).toHaveCount(0);
  const stock = await card.locator('.stock-badge').boundingBox();
  const cart = await card.locator('.card-cart').boundingBox();
  expect(stock && cart && cart.x > stock.x + stock.width).toBeTruthy();
  expect(stock && cart && Math.abs(cart.y - stock.y) < 10).toBeTruthy();
  await card.getByRole('link', { name: 'View Château Rosé' }).click();
  await expect(page.getByRole('heading', { name: 'Château Rosé', exact: true })).toBeVisible();
  await expect(page.getByText('A detailed bottle description.')).toBeVisible();
  await expect(page.getByRole('radiogroup', { name: 'Select size' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ caret: 'initial', path: 'test-results/product-details-mobile.png' });
  await page.getByRole('link', { name: 'Back to shop' }).click();
  await expect(page).toHaveURL(/\/shop$/);
  await page.goto('/product/000000000000000000000099');
  await expect(page.getByRole('heading', { name: 'This page is not in our collection.' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Add .* to cart/ })).toHaveCount(0);
});

test('platform-style filter drawer applies together, cancels pending edits, removes chips and resets', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/shop');
  const opener = page.getByRole('button', { name: 'Open filters sidebar' });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'Filters', exact: true });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('Wine', { exact: true }).check();
  await dialog.getByLabel('Min price (₦)').fill('2500');
  await dialog.getByLabel('Max price (₦)').fill('2000');
  await expect(dialog.getByRole('alert')).toBeVisible();
  await expect(dialog.getByRole('button', { name: /Show .* bottles/ })).toBeDisabled();
  await dialog.getByLabel('Min price (₦)').fill('2000');
  await dialog.getByLabel('Max price (₦)').fill('2500');
  await expect(page.locator('.result-count')).toHaveText('Showing 12 of 26 bottles');
  await dialog.getByRole('button', { name: 'Show 6 bottles' }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('.result-count')).toHaveText('Showing 6 of 6 bottles');
  await expect(page.getByRole('button', { name: 'Remove Wine filter' })).toBeVisible();
  await opener.click();
  await dialog.getByLabel('Min price (₦)').fill('999999');
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  await expect(page.locator('.result-count')).toHaveText('Showing 6 of 6 bottles');
  await page.getByRole('button', { name: 'Remove Wine filter' }).click();
  await expect(page.getByRole('button', { name: 'Remove Wine filter' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Reset filters' }).click();
  await expect(page.locator('.result-count')).toHaveText('Showing 12 of 26 bottles');
  await page.getByRole('button', { name: '2 columns', exact: true }).click();
  await expect(page.locator('.shop-grid')).toHaveCSS('grid-template-columns', /.+/);
  expect(await page.locator('.shop-grid').evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(2);
  await page.setViewportSize({ width: 390, height: 844 });
  await opener.click();
  await expect(dialog).toBeVisible();
  await expect.poll(async () => Math.round((await dialog.boundingBox())?.x ?? -1)).toBe(0);
  await page.screenshot({ caret: 'initial', path: 'test-results/shop-filter-drawer-mobile.png' });
  expect(await dialog.evaluate(el => el.scrollWidth <= window.innerWidth)).toBe(true);
  await dialog.getByRole('button', { name: 'Clear all', exact: true }).click();
  await dialog.getByRole('button', { name: 'Show 26 bottles' }).click();
  await expect(opener).toBeFocused();
});

test('filter options show contextual counts, searchable empty states and restore applied filters on reload', async ({ page }) => {
  await page.goto('/shop');
  await page.getByRole('button', { name: 'Open filters sidebar' }).click();
  const dialog = page.getByRole('dialog', { name: 'Filters', exact: true });
  await dialog.getByRole('searchbox', { name: 'Search filter options' }).fill('not-an-option');
  await expect(dialog.getByText('No matching options. Try another word.')).toHaveCount(3);
  await dialog.getByRole('searchbox', { name: 'Search filter options' }).fill('');
  await dialog.getByLabel('Wine', { exact: true }).check();
  await expect(dialog.locator('label:has(input[aria-label="France"]) small')).toHaveText('25');
  await dialog.getByLabel('Min price (₦)').fill('2000');
  await expect(dialog.getByLabel('50cl', { exact: true })).toBeDisabled();
  await dialog.getByLabel('Min price (₦)').fill('');
  await dialog.getByRole('button', { name: 'Show 25 bottles' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Remove Wine filter' })).toBeVisible();
  await expect(page.locator('.result-count')).toHaveCount(1);
  await expect(page.locator('.result-count')).toHaveText('Showing 12 of 25 bottles');
});

test('shop uses linked API banners with responsive artwork and slider controls', async ({ page }) => {
  await page.goto('/shop');
  const slider = page.getByRole('region', { name: 'Featured shop collection' });
  await expect(slider.getByRole('img', { name: 'Featured shop bottles', exact: true })).toBeVisible();
  await expect(slider.getByRole('link', { name: 'Shop wine' })).toHaveAttribute('href', '/shop?type=wine');
  expect(await slider.evaluate(el => Math.round(el.getBoundingClientRect().width))).toBe(await page.evaluate(() => innerWidth));
  await slider.getByRole('button', { name: 'Next banner' }).click();
  await expect(slider.getByRole('img', { name: 'Second shop banner' })).toBeVisible();
  await slider.getByRole('button', { name: 'Show banner 1' }).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => slider.locator('img').evaluate((el: HTMLImageElement) => el.currentSrc)).toContain('/mobile.svg');
  await slider.getByRole('link', { name: 'Shop wine' }).click();
  await expect(page.getByRole('button', { name: 'Remove Wine filter' })).toBeVisible();
});

test('navigation search works from home and mobile, restores focus and preserves shop filters', async ({ page }) => {
  await page.goto('/');
  const opener = page.getByRole('button', { name: 'Open search', exact: true });
  await opener.click();
  const dialog = page.getByRole('dialog', { name: 'Search the collection', exact: true });
  await expect(dialog.getByRole('searchbox')).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(opener).toBeFocused();
  await page.keyboard.press('/');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('searchbox').fill('chateau rose');
  await dialog.getByRole('button', { name: 'Search bottles', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Château Rosé', exact: true })).toBeVisible();
  await expect(page.locator('.shop-filter-toolbar input[type=search]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Wine', exact: true }).click();
  await searchBottles(page, 'live bottle 26');
  await expect(page.getByRole('button', { name: 'Remove Wine filter' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Live Bottle 26', exact: true })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 700 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await opener.click();
  await expect(dialog.getByRole('searchbox')).toHaveValue('live bottle 26');
  expect(await dialog.evaluate(el => el.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ caret: 'initial', path: 'test-results/nav-search-mobile.png' });
  await dialog.getByRole('button', { name: 'Close search' }).click();
  await expect(opener).toBeFocused();
});

test('shop skips introduction, fills screen with five desktop cards and two phone cards', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto('/shop');
  await expect(page.locator('.shop-masthead, .shop-stats')).toHaveCount(0);
  await expect(page.getByText('Find something for every table and every toast.', { exact: false })).toHaveCount(0);
  // The streaming skeleton and the loaded grid coexist briefly; both carry the
  // class, so target the real one rather than the aria-hidden placeholder.
  const grid = page.locator('.shop-grid:not([aria-hidden])');
  await expect(grid).toHaveCount(1);
  await expect(grid).toBeVisible();
  expect(await grid.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(5);
  const desktop = await grid.boundingBox();
  expect(desktop?.x).toBe(0);
  expect(Math.round(desktop?.width || 0)).toBe(1920);
  await page.locator('#collection').scrollIntoViewIfNeeded();
  await page.screenshot({ caret: 'initial', path: 'test-results/shop-five-columns.png' });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await grid.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length)).toBe(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.screenshot({ caret: 'initial', path: 'test-results/shop-two-columns-mobile.png' });
});

test('card adds the real size directly and lets customers choose among multiple sizes', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/shop');
  const single = page.getByRole('button', { name: 'Add Live Bottle 03 to cart' });
  await single.click();
  await expect(page).toHaveURL(/\/shop$/);
  await expect(page.getByRole('button', { name: 'Cart 1', exact: true })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('wyn-city-cart-live') || '[]')[0]))
    .toMatchObject({ sizeId: 'size-2', label: '75cl', price: 1200, quantity: 1 });
  const multiple = page.getByRole('button', { name: 'Add Château Rosé to cart' });
  await multiple.click();
  const picker = page.getByRole('dialog', { name: 'Choose a size for Château Rosé' });
  await expect(picker).toBeVisible();
  await expect(picker.getByRole('button', { name: 'Select a size to continue' })).toBeDisabled();
  await expect(picker.getByRole('radio', { name: /50cl/ })).toBeDisabled();
  await picker.getByRole('radio', { name: /75cl/ }).check();
  await page.screenshot({ caret: 'initial', path: 'test-results/card-size-picker-mobile.png' });
  await picker.getByRole('button', { name: /Add 75cl to cart/ }).click();
  await expect(picker).not.toBeVisible();
  await expect(multiple).toBeFocused();
  await expect(page.getByRole('button', { name: 'Cart 2', exact: true })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('wyn-city-cart-live') || '[]').find((line: { sizeId: string }) => line.sizeId === 'ready')))
    .toMatchObject({ label: '75cl', price: 1000, quantity: 1, maximum: 2 });
  await multiple.click();
  await picker.getByRole('radio', { name: /75cl/ }).check();
  await picker.getByRole('button', { name: /Add 75cl to cart/ }).click();
  await expect(multiple).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Cart 3', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('cart images survive reload, older carts load images, and drawer motion respects preferences', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto('/shop');
  await page.getByRole('button', { name: 'Add Live Bottle 03 to cart' }).click();
  await page.getByRole('button', { name: 'Cart 1', exact: true }).click();
  const drawer = page.getByRole('dialog', { name: /Your cart/ });
  const image = drawer.getByRole('img', { name: 'Live Bottle 03', exact: true });
  await expect(image).toBeVisible();
  await expect(image).toHaveAttribute('src', 'http://127.0.0.1:3004/bottle.svg');
  await expect.poll(() => image.evaluate((node: HTMLImageElement) => node.complete && node.naturalWidth > 0)).toBe(true);
  await expect.poll(() => drawer.evaluate(node => node.getAnimations().filter(animation => animation.playState === 'running').length)).toBe(0);
  await page.screenshot({ caret: 'initial', path: 'test-results/cart-images-mobile.png' });
  await page.getByRole('button', { name: 'Close cart' }).click();
  await expect(drawer).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Cart 1', exact: true })).toBeFocused();
  await page.evaluate(() => {
    const lines = JSON.parse(localStorage.getItem('wyn-city-cart-live') || '[]');
    delete lines[0].imageUrl;
    localStorage.setItem('wyn-city-cart-live', JSON.stringify(lines));
  });
  await page.reload();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.getByRole('button', { name: 'Cart 1', exact: true }).click();
  await expect(image).toBeVisible();
  expect(await drawer.evaluate(node => node.getAnimations().length)).toBe(0);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screenshot({ caret: 'initial', path: 'test-results/cart-images-desktop.png' });
  await page.route('**/bottle.svg', route => route.abort());
  await page.reload();
  await page.getByRole('button', { name: 'Cart 1', exact: true }).click();
  await expect(drawer.getByRole('img', { name: 'Image unavailable for Live Bottle 03' })).toBeVisible();
  await expect(drawer.getByRole('link', { name: 'Continue to checkout ↗' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(drawer).not.toBeVisible();
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe('hidden');
});

test('saved cart uses fresh size stock and keeps its thumbnail inside the frame', async ({ page }) => {
  await page.goto('/shop');
  await page.evaluate(() => localStorage.setItem('wyn-city-cart-live', JSON.stringify([{
    subProductId: '000000000000000000000001', sizeId: 'ready', name: 'Château Rosé', label: '75cl', price: 1, quantity: 9, maximum: 99, alcoholic: true,
  }])));
  await page.reload();
  await expect(page.getByRole('button', { name: 'Cart 2', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Cart 2', exact: true }).click();
  const drawer = page.getByRole('dialog', { name: /Your cart/ });
  await expect(drawer.getByRole('button', { name: 'Increase Château Rosé' })).toBeDisabled();
  await expect(drawer.getByText('₦2,000.00', { exact: true })).toHaveCount(2);
  await expect(drawer.getByRole('img', { name: 'Château Rosé', exact: true })).toBeVisible();
  await expect.poll(() => drawer.evaluate(node => node.getAnimations().filter(animation => animation.playState === 'running').length)).toBe(0);
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const frame = await drawer.locator('.cart-thumbnail').boundingBox();
    const image = await drawer.locator('.cart-thumbnail img').boundingBox();
    expect(frame && image && image.x >= frame.x && image.y >= frame.y && image.x + image.width <= frame.x + frame.width && image.y + image.height <= frame.y + frame.height).toBeTruthy();
  }
  await page.getByRole('button', { name: 'Close cart' }).click();
  await expect(drawer).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Add Château Rosé to cart' })).toBeDisabled();
});

test('filter toolbar collapses into a side button on scroll and expands when returning', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/shop');
  const toolbar = page.locator('.shop-filter-toolbar');
  const compact = page.locator('.compact-filter-button');
  await expect(toolbar).toHaveCount(1);
  await expect(page.locator('.product-card')).toHaveCount(12);
  await expect(toolbar).not.toHaveAttribute('inert');
  await page.locator('.product-card').nth(6).scrollIntoViewIfNeeded();
  await expect(toolbar).toHaveAttribute('inert', '');
  await expect(compact).toHaveAttribute('data-visible', 'true');
  await expect(compact).toHaveCSS('opacity', '1');
  await expect(compact).toHaveCSS('transform', 'matrix(1, 0, 0, 1, 0, 0)');
  const bounds = await compact.boundingBox();
  expect(bounds && bounds.width === 56 && bounds.x > 300 && bounds.x + bounds.width <= 390).toBeTruthy();
  await compact.click();
  const dialog = page.getByRole('dialog', { name: 'Filters', exact: true });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(compact).toBeFocused();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await expect(toolbar).not.toHaveAttribute('inert');
  await expect(compact).toHaveAttribute('inert', '');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => compact.evaluate(node => parseFloat(getComputedStyle(node).transitionDuration))).toBeLessThan(.001);
});

test('product detail supports gallery zoom and bounded quantity selection for each size', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/product/000000000000000000000001');
  await expect(page.getByRole('heading', { name: 'Château Rosé', exact: true })).toBeVisible();
  await expect(page.getByRole('radio', { name: '75cl', exact: true })).toBeChecked();
  await page.getByRole('button', { name: 'Increase purchase quantity' }).click();
  await expect(page.getByLabel('Purchase quantity', { exact: true })).toHaveText('2');
  await expect(page.getByRole('button', { name: 'Increase purchase quantity' })).toBeDisabled();
  await page.getByRole('radio', { name: '50cl — Unavailable', exact: true }).check();
  await expect(page.getByRole('button', { name: 'Add Château Rosé to cart' })).toBeDisabled();
  await expect(page.getByLabel('Purchase quantity', { exact: true })).toHaveText('1');
  await page.getByRole('radio', { name: '75cl', exact: true }).check();
  await page.getByRole('button', { name: 'Increase purchase quantity' }).click();
  await page.getByRole('button', { name: 'Add Château Rosé to cart' }).click();
  await expect(page.getByRole('button', { name: 'Cart 2', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add Château Rosé to cart' })).toHaveText('Limit reached');
  await page.getByRole('button', { name: 'Next product image' }).click();
  await expect(page.locator('.detail-image-stage').getByRole('img', { name: 'Second bottle view' })).toBeVisible();
  await expect.poll(() => page.locator('.detail-image-stage img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Show product image 1' }).click();
  await expect(page.getByRole('button', { name: 'Show product image 1' })).toHaveAttribute('aria-pressed', 'true');
  const enlarge = page.getByRole('button', { name: 'Enlarge product image' });
  await enlarge.click();
  const zoom = page.getByRole('dialog', { name: 'Image of Château Rosé' });
  await expect(zoom).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(zoom).not.toBeVisible();
  await expect(enlarge).toBeFocused();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await page.screenshot({ caret: 'initial', path: 'test-results/product-detail-refined-mobile.png', fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.screenshot({ caret: 'initial', path: 'test-results/product-detail-refined-desktop.png', fullPage: true });
});

// Next.js keeps the outgoing route mounted while the next one streams in, so two
// product pages can briefly hold a track, one of them hidden. Scoping every
// assertion to :visible removes that race instead of polling against it. The
// carousel also measures its page count after paint, so wait for real geometry.
// (:visible is Playwright-only; querySelectorAll in evaluate must filter itself.)
const settleTrack = async (page: import('@playwright/test').Page) => {
  const track = page.locator('.detail-related-track:visible');
  await expect(track).toHaveCount(1);
  await expect(track.locator('.detail-related-item')).toHaveCount(8);
  // Both halves must be non-zero: the dot count and the measured width.
  await expect
    .poll(() => page.evaluate(() => {
      const list = [...document.querySelectorAll<HTMLElement>('.detail-related-track')]
        .find(node => node.getClientRects().length > 0 && node.clientWidth > 0);
      const dots = [...document.querySelectorAll('.related-dot')]
        .filter(node => (node as HTMLElement).getClientRects().length > 0);
      return list ? `${dots.length}:${Math.round(list.clientWidth)}` : '0:0';
    }))
    .toMatch(/^[1-9]\d*:[1-9]\d*$/);
  const dots = page.locator('.related-dot:visible');
  expect(await dots.count()).toBeGreaterThanOrEqual(1);
  await expect(page.locator('.related-arrow:visible')).toHaveCount((await dots.count()) > 1 ? 2 : 0);
  return track;
};

// Everything below is scoped to visible controls: the outgoing route can still be
// mounted for a beat, and asserting against a hidden twin gives false results.
const visibleDot = (page: import('@playwright/test').Page, index = 0) =>
  page.locator('.related-dot:visible').nth(index);
const nextArrow = (page: import('@playwright/test').Page) =>
  page.getByRole('button', { name: 'Next bottles', exact: true });
const prevArrow = (page: import('@playwright/test').Page) =>
  page.getByRole('button', { name: 'Previous bottles', exact: true });

// Measures the visible track: bottles per screen, item count and scroll offset.
const geometry = (page: import('@playwright/test').Page) =>
  page.evaluate(() => {
    const list = [...document.querySelectorAll<HTMLElement>('.detail-related-track')]
      .find(node => node.getClientRects().length > 0) as HTMLElement;
    const items = [...list.children] as HTMLElement[];
    const step = items[1].offsetLeft - items[0].offsetLeft;
    const gap = step - items[0].offsetWidth;
    return {
      perPage: Math.round((list.clientWidth + gap) / step),
      count: items.length,
      scrollLeft: list.scrollLeft,
    };
  });

test('product detail suggests eight related bottles across a measured carousel', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/product/000000000000000000000001');
  const track = await settleTrack(page);
  // The bottle being viewed is never suggested back to the customer.
  await expect(track.getByRole('heading', { name: 'Ch\u00e2teau Ros\u00e9', exact: true })).toHaveCount(0);

  // Page geometry is measured from the rendered track, so the dots must equal the
  // real page count at this width rather than a hard-coded number.
  const first = await geometry(page);
  expect(first.perPage).toBe(4);
  expect(first.count).toBe(8);
  await expect(page.locator('.related-dot:visible')).toHaveCount(2);
  await expect(prevArrow(page)).toBeDisabled();
  await expect(visibleDot(page, 0)).toHaveAttribute('aria-pressed', 'true');

  // The extra bottles sit off-screen rather than wrapping onto a second row.
  expect(first.scrollLeft).toBe(0);
  expect(await track.evaluate((node: HTMLElement) => node.scrollWidth > node.clientWidth)).toBe(true);

  await nextArrow(page).click();
  await expect.poll(() => track.evaluate((node: HTMLElement) => node.scrollLeft)).toBeGreaterThan(0);
  await expect(visibleDot(page, 1)).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.related-dot[aria-pressed="true"]:visible')).toHaveCount(1);
  await expect(prevArrow(page)).toBeEnabled();
  await expect(nextArrow(page)).toBeDisabled();

  await prevArrow(page).click();
  await expect.poll(() => track.evaluate((node: HTMLElement) => Math.round(node.scrollLeft))).toBe(0);
  await expect(visibleDot(page, 0)).toHaveAttribute('aria-pressed', 'true');

  // Keyboard paging drives the same track as the buttons.
  await track.focus();
  await page.keyboard.press('ArrowRight');
  await expect.poll(() => track.evaluate((node: HTMLElement) => node.scrollLeft)).toBeGreaterThan(0);
  await expect(visibleDot(page, 1)).toHaveAttribute('aria-pressed', 'true');
});

test('related carousel reaches its partial last page without snapping back', async ({ page }) => {
  // 8 bottles in 3 columns leaves a final page of two, whose first item sits beyond
  // max scroll. Selecting it must resolve to that page, not the one before it.
  await page.setViewportSize({ width: 1100, height: 900 });
  await page.goto('/product/000000000000000000000001');
  const track = await settleTrack(page);
  await expect(page.locator('.related-dot:visible')).toHaveCount(3);
  // Read the pressed dot inside the visible track only, so a mounted-but-hidden
  // twin from the outgoing route cannot contribute its own position.
  // Dots are siblings of the track, not children, so they are read at page level
  // and filtered to visible ones — a mounted-but-hidden twin from the outgoing
  // route carries its own set and would otherwise shift these indices.
  const pressed = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('.related-dot')]
        .filter(node => (node as HTMLElement).getClientRects().length > 0)
        .reduce((found, node, index) => (node.getAttribute('aria-pressed') === 'true' ? index : found), -1),
    );
  const walked: number[] = [];
  for (let index = 0; index < 3; index++) {
    await page.locator('.related-dot:visible').nth(index).click();
    await expect.poll(pressed).toBe(index);
    // Smooth scrolling is still running when the poll first sees the right value,
    // so only record it once it holds still for a beat.
    await page.waitForTimeout(450);
    expect(await pressed()).toBe(index);
    walked.push(await pressed());
  }
  expect(walked).toEqual([0, 1, 2]);
  await expect(page.locator('.related-dot[aria-pressed="true"]:visible')).toHaveCount(1);
  await expect(nextArrow(page)).toBeDisabled();
  await expect(prevArrow(page)).toBeEnabled();
  // The last page is fully scrolled, so nothing is unreachable.
  expect(Math.round(await track.evaluate((node: HTMLElement) => node.scrollLeft))).toBe(
    Math.round(await track.evaluate((node: HTMLElement) => node.scrollWidth - node.clientWidth)),
  );
});

test('related carousel never overflows the page and keeps its controls in step', async ({ page }) => {
  for (const width of [1440, 1000, 800, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/product/000000000000000000000001');
    const track = await settleTrack(page);
    const state = await page.evaluate(() => {
      const list = [...document.querySelectorAll<HTMLElement>('.detail-related-track')]
        .find(node => node.getClientRects().length > 0) as HTMLElement;
      const items = [...list.children] as HTMLElement[];
      const step = items[1].offsetLeft - items[0].offsetLeft;
      const gap = step - items[0].offsetWidth;
      const dots = [...document.querySelectorAll('.related-dot')]
        .filter(node => (node as HTMLElement).getClientRects().length > 0);
      const arrows = [...document.querySelectorAll('.related-arrow')]
        .filter(node => (node as HTMLElement).getClientRects().length > 0);
      return {
        perPage: Math.round((list.clientWidth + gap) / step),
        dots: dots.length,
        arrows: arrows.length,
        overflow: document.documentElement.scrollWidth > innerWidth,
      };
    });
    expect(state.perPage).toBeGreaterThanOrEqual(1);
    expect(state.dots).toBe(Math.ceil(8 / state.perPage));
    expect(state.overflow).toBe(false);
    // Arrows only appear once there is more than one page to reach.
    expect(state.arrows).toBe(state.dots > 1 ? 2 : 0);
    expect(await track.evaluate((node: HTMLElement) => node.scrollWidth >= node.clientWidth)).toBe(true);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/product/000000000000000000000001');
  await settleTrack(page);
  await page.locator('.detail-related:visible').first().scrollIntoViewIfNeeded();
  await page.screenshot({ caret: 'initial', path: 'test-results/product-related-mobile.png' });
});
