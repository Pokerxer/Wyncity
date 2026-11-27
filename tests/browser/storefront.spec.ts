import { test, expect } from '@playwright/test';
import { searchBottles } from './search-helper';
test('drink type slider pages with arrows, keyboard and native scrolling on desktop and mobile', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1000, height: 1000 });
  await page.goto('/');
  const slider = page.getByRole('group', { name: 'Drink type categories' });
  await slider.scrollIntoViewIfNeeded();
  const previous = page.getByRole('button', { name: 'Previous drink types' });
  const next = page.getByRole('button', { name: 'Next drink types' });
  await expect(previous).toBeDisabled();
  await expect(next).toBeEnabled();
  await next.click();
  await expect.poll(() => slider.evaluate(node => node.scrollLeft)).toBeGreaterThan(0);
  await expect(next).toBeDisabled();
  await previous.click();
  await expect.poll(() => slider.evaluate(node => node.scrollLeft)).toBeLessThan(3);
  await page.setViewportSize({ width: 390, height: 844 });
  await slider.focus();
  await page.keyboard.press('End');
  await expect(next).toBeDisabled();
  await expect(previous).toBeEnabled();
  await page.keyboard.press('Home');
  await expect(previous).toBeDisabled();
  await slider.evaluate(node => node.scrollTo({ left: node.scrollWidth }));
  await expect(next).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: 'test-results/drink-type-slider-mobile.png', caret: 'initial' });
});
test('search, categories, variants, cart quantities and refresh persistence', async ({
  page,
}) => {
  await page.goto('/shop');
  await expect(
    page.getByRole('heading', { name: 'Shop' }),
  ).toBeVisible();
  await expect(
    page.getByText(/Sample products and illustrative prices/),
  ).toBeVisible();
  await searchBottles(page, 'Merlot');
  await expect(
    page.getByRole('heading', { name: 'Carillonade Merlot' }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'The Famous Grouse' }),
  ).toHaveCount(0);
  await page
    .getByRole('link', { name: 'View Carillonade Merlot' })
    .click();
  await expect(page).toHaveURL(/\/product\//);
  await expect(page.getByRole('heading', { name: 'Carillonade Merlot', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Add Carillonade Merlot to cart' }).click();
  await page.getByRole('button', { name: /Cart 1/ }).click();
  await page.getByRole('link', { name: 'Continue to checkout ↗' }).click();
  await expect(page.getByRole('dialog', { name: /Your cart/ })).not.toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Your cart', exact: true }),
  ).toBeVisible();
  await page
    .getByRole('button', { name: 'Increase Carillonade Merlot' })
    .click();
  await expect(page.getByRole('button', { name: /Cart 2/ })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: /Cart 2/ })).toBeVisible();
  await expect(page.getByLabel('I confirm I am 18 or over.')).toBeVisible();
  await expect(
    page.getByRole('button', { name: /Continue to Paystack/ }),
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Remove Carillonade Merlot', exact: true }).click();
  await expect(
    page.getByRole('heading', {
      name: 'Your cart is waiting for a good bottle.',
    }),
  ).toBeVisible();
});
test('mobile catalogue, category filter and payment preview have no horizontal overflow', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/shop');
  await page.getByRole('button', { name: 'Juice', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Ceres Guava' }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Carillonade Merlot' }),
  ).toHaveCount(0);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({ caret: 'initial',
    path: 'test-results/wyn-city-mobile.png',
    fullPage: true,
  });
  await page.goto('/checkout/return?status=success');
  await expect(
    page.getByText('Payments are disabled in this design preview.'),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Here’s to a good choice.' }),
  ).toHaveCount(0);
});
test('narrow API routes deny forged checkout handles and foreign-origin mutations', async ({
  request,
}) => {
  const quote = await request.post('/api/quote', {
    headers: { origin: 'https://foreign.example' },
    data: {},
  });
  expect(quote.status()).toBe(403);
  const status = await request.get('/api/checkout/status', {
    headers: { cookie: 'wc_checkout=forged.signature' },
  });
  expect(status.status()).toBe(404);
});
test('desktop storefront preview', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/shop');
  await expect(
    page.getByRole('heading', { name: 'Shop' }),
  ).toBeVisible();
  await searchBottles(page, 'Merlot');
  await expect(page.getByRole('heading', { name: 'The Famous Grouse' })).toHaveCount(0);
  await searchBottles(page, '');
  await expect(page.getByRole('heading', { name: 'The Famous Grouse' })).toBeVisible();
  await page.screenshot({ caret: 'initial',
    path: 'test-results/wyn-city-desktop.png',
    fullPage: true,
  });
});

test('responsive navigation supports dismissal, section links and persistent cart access', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const navigation = page.getByRole('navigation', { name: 'Main navigation' });
  const menu = page.getByRole('button', { name: 'Open menu' });
  await expect(navigation).toBeHidden();
  await expect(page.getByRole('button', { name: 'Cart 0' })).toBeVisible();
  await menu.click();
  await expect(page.getByRole('button', { name: 'Close menu' })).toHaveAttribute('aria-expanded', 'true');
  await expect(navigation).toBeVisible();
  await expect(navigation.getByRole('link', { name: 'Home', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
  await expect(navigation).toBeHidden();
  await menu.click();
  await navigation.getByRole('link', { name: 'Shop', exact: true }).click();
  await expect(page).toHaveURL(/\/shop$/);
  await expect(navigation).toBeHidden();
  await menu.click();
  await expect(navigation.getByRole('link', { name: 'Shop', exact: true })).toHaveAttribute('aria-current', 'page');
  await page.mouse.click(10, 600);
  await expect(navigation).toBeHidden();
  await menu.click();
  await page.setViewportSize({ width: 1024, height: 768 });
  await expect(navigation).toBeVisible();
  await expect(menu).toBeHidden();
  await page.setViewportSize({ width: 320, height: 700 });
  await expect(navigation).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Cart 0' }).click();
  await expect(page.getByRole('dialog', { name: 'Your cart (0)' })).toBeVisible();
  await page.getByRole('button', { name: 'Close cart' }).click();
  await menu.click();
  await navigation.getByRole('link', { name: 'Occasions', exact: true }).click();
  await expect(page).toHaveURL(/\/#occasions$/);
  await expect(page.locator('#occasions')).toBeVisible();
  await expect(navigation).toBeHidden();
  await menu.click();
  await page.screenshot({ caret: 'initial', path: 'test-results/wyn-city-mobile-navigation.png' });
});

test('API hero uses responsive artwork and keeps browsing usable if the image fails', async ({ page }) => {
  await page.goto('/');
  const image = page.getByRole('img', { name: 'Featured Wyn City bottles', exact: true });
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate((element) => (element as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
  await expect(page.getByText('Discover a bottle for your next good moment.')).toHaveCount(0);
  await expect(page.locator('.hero-bottles')).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => image.evaluate((element) => (element as HTMLImageElement).currentSrc)).toContain('/mobile.svg');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.locator('.banner-media').getByRole('link').click();
  await expect(page).toHaveURL(/\/shop$/);
  await page.route('**/mobile.svg', (route) => route.abort());
  await page.goto('/');
  await expect(page.getByText('The banner image is currently unavailable.')).toBeVisible();
  await expect(page.locator('#home-collection .product-card')).toHaveCount(6);
  await expect(page.getByRole('link', { name: 'Explore the collection' })).toHaveAttribute('href', '/shop');
  await expect(page.locator('.hero-bottles')).toHaveCount(0);
});

test('image-only hero slider wraps, supports keyboard and dots, and links images', async ({ page }) => {
  await page.goto('/');
  const hero = page.getByRole('region', { name: 'Featured collection' });
  await expect(hero.locator('h1, h2, .hero-copy')).toHaveCount(0);
  await expect(hero.getByRole('img', { name: 'Featured Wyn City bottles' })).toBeVisible();
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await expect.poll(async () => {
      const frame = await hero.locator('.banner-media').boundingBox();
      const previous = await hero.getByRole('button', { name: 'Previous banner' }).boundingBox();
      const next = await hero.getByRole('button', { name: 'Next banner' }).boundingBox();
      const controls = await hero.locator('.slider-controls').boundingBox();
      return !!(frame && previous && next && controls &&
        controls.y >= frame.y && controls.y + controls.height <= frame.y + frame.height &&
        controls.x >= frame.x && controls.x + controls.width <= frame.x + frame.width &&
        Math.abs(previous.y + previous.height / 2 - frame.y - frame.height / 2) < 1 &&
        previous.x >= frame.x && previous.x + previous.width < frame.x + frame.width / 2 &&
        next.x > frame.x + frame.width / 2 && next.x + next.width <= frame.x + frame.width);
    }).toBe(true);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
  await hero.getByRole('button', { name: 'Next banner' }).click();
  await expect(hero.getByRole('img', { name: 'Second collection banner' })).toBeVisible();
  await expect(hero.locator('.banner-media a')).toHaveAttribute('href', '/checkout');
  await page.keyboard.press('ArrowRight');
  await expect(hero.getByRole('img', { name: 'Featured Wyn City bottles' })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await hero.dispatchEvent('touchstart', { touches: [{ identifier: 1, clientX: 300, clientY: 180 }] });
  await hero.dispatchEvent('touchend', { changedTouches: [{ identifier: 1, clientX: 80, clientY: 180 }] });
  await expect(hero.getByRole('img', { name: 'Second collection banner' })).toBeVisible();
  await hero.getByRole('button', { name: 'Show banner 2' }).click();
  await expect(hero.getByRole('button', { name: 'Show banner 2' })).toHaveAttribute('aria-pressed', 'true');
  await hero.locator('.banner-media a').click();
  await expect(page).toHaveURL(/\/checkout$/);
});

test('home shows a product selection and its shopping links open the dedicated shop', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('region', { name: 'Featured collection' })).toBeVisible();
  await expect(page.locator('#home-collection .product-card').first()).toBeVisible();
  await expect(page.locator('.catalogue-toolbar, #collection')).toHaveCount(0);
  await page.getByRole('link', { name: 'Find your bottle' }).click();
  await expect(page).toHaveURL(/\/shop$/);
  await expect(page.getByRole('heading', { name: 'Shop', exact: true })).toBeVisible();
  await expect(page.locator('.product-card')).toHaveCount(6);
});

test('hero auto-advances, supports pause and keeps navigation above banner artwork', async ({ page }) => {
  await page.clock.install();
  await page.goto('/');
  const hero = page.getByRole('region', { name: 'Featured collection' });
  await expect(hero.getByRole('img', { name: 'Featured Wyn City bottles' })).toBeVisible();
  const header = await page.locator('.header').boundingBox();
  const artwork = await hero.locator('.banner-media').boundingBox();
  expect(header && artwork && Math.abs(header.y + header.height - artwork.y) < 2).toBeTruthy();
  await page.mouse.move(1, 1);
  await page.clock.fastForward(5100);
  await expect(hero.getByRole('img', { name: 'Second collection banner' })).toBeVisible();
  await hero.getByRole('button', { name: 'Pause automatic banners' }).click();
  await page.locator('.wordmark').focus();
  await page.mouse.move(1, 1);
  await page.clock.fastForward(10000);
  await expect(hero.getByRole('img', { name: 'Second collection banner' })).toBeVisible();
  await hero.getByRole('button', { name: 'Resume automatic banners' }).click();
  await page.locator('.wordmark').focus();
  await page.mouse.move(1, 1);
  await page.clock.fastForward(5100);
  await expect(hero.getByRole('img', { name: 'Featured Wyn City bottles' })).toBeVisible();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.fastForward(10000);
  await expect(hero.getByRole('img', { name: 'Featured Wyn City bottles' })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => window.scrollTo(0, 0));
  const mobileHeader = await page.locator('.header').boundingBox();
  const mobileArt = await hero.locator('.banner-media').boundingBox();
  expect(mobileHeader && mobileArt && Math.abs(mobileHeader.y + mobileHeader.height - mobileArt.y) < 2).toBeTruthy();
  await page.goto('/checkout');
  await expect(page.locator('.header')).toHaveCSS('margin-bottom', '0px');
});
