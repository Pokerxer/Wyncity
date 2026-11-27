import { test, expect } from '@playwright/test';
import { checkSurface } from './migration-probes';

test('migration preserves computed styles and responsive surface screenshots', async ({ page }, info) => {
  test.setTimeout(120000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const id = info.project.name === 'live' ? '000000000000000000000001' : 'merlot';
  // Read the demo ID through its real product link rather than assuming a fixture ID.
  await page.goto('/shop');
  await expect(page.locator('.product-card').first()).toBeVisible();
  const href = info.project.name === 'live' ? `/product/${id}` : await page.locator('.product-image-link').first().getAttribute('href');
  for (const width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto('/');
    await expect(page.locator('.hero-slider:visible')).toBeVisible();
    await checkSurface(page, info, `home-${width}`);
    await page.goto('/shop');
    const grid = page.locator('.shop-grid:not([aria-hidden]):visible');
    await expect.poll(() => grid.locator('.product-card').count()).toBeGreaterThan(0);
    await expect(grid).toHaveCSS('display', 'grid');
    await expect.poll(() => grid.evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)).toBe(width === 1440 ? 5 : 2);
    await expect(page.locator('.shop-page:visible')).toHaveCSS('max-width', 'none');
    await checkSurface(page, info, `shop-${width}`);
    await page.goto(href!);
    const detail = page.locator('.product-detail:visible');
    await expect(detail).toBeVisible();
    await expect(detail).toHaveCSS('display', 'grid');
    await expect(page.locator('.product-page:visible')).toHaveCSS('max-width', '1400px');
    await expect.poll(() => detail.evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)).toBe(width === 1440 ? 2 : 1);
    await expect(page.locator('.detail-image-stage:visible')).toHaveCSS('position', 'relative');
    await expect(page.locator('.detail-image-stage:visible')).toHaveCSS('aspect-ratio', width === 1440 ? '5 / 6' : '1 / 1');
    const track = page.locator('.detail-related-track:visible').filter({ has: page.locator('.product-card') });
    await expect(track).toBeVisible();
    await expect(track).toHaveCSS('overflow-x', 'auto');
    const pages = Math.ceil(await track.locator('li').count() / (width === 1440 ? 4 : 1));
    await expect.poll(() => page.locator('.related-dot:visible').count()).toBe(pages > 1 ? pages : 0);
    await checkSurface(page, info, `detail-${width}`);
    const modal = page.locator('.cart-modal');
    await expect(modal).toHaveCSS('display', 'none');
    await expect(modal).toHaveCSS('position', 'fixed');
    await page.getByRole('button', { name: 'Cart 0', exact: true }).click();
    await expect(modal).toHaveCSS('display', 'flex');
    await expect(modal).toHaveCSS('flex-direction', 'column');
    await checkSurface(page, info, `cart-${width}`);
    await page.getByRole('button', { name: 'Close cart' }).click();
    await expect(modal).not.toBeVisible();
    await page.request.post('/api/auth/sign-in', { headers: { Origin: 'http://localhost:3005' }, data: { email: 'ada@example.com', password: 'Bottle123!' } });
    await page.goto('/checkout');
    await expect(page.getByRole('heading', { name: 'Your cart is waiting for a good bottle.' })).toBeVisible();
    await checkSurface(page, info, `checkout-${width}`);
  }
});
