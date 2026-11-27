import { test, expect } from '@playwright/test';

test('footer navigation, contact links and responsive layout work across pages', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/shop');
  const footer = page.getByRole('contentinfo', { name: 'Store information' });
  await footer.scrollIntoViewIfNeeded();
  await expect(page.locator('.compact-filter-button')).toHaveAttribute('inert', '');
  await expect(footer.getByRole('link', { name: 'Wine', exact: true })).toHaveAttribute('href', '/shop?type=wine#collection');
  expect(await footer.locator('.ui-footer-columns').evaluate(node => getComputedStyle(node).gridTemplateColumns.split(' ').length)).toBe(4);
  if (info.project.name === 'live') {
    await expect(footer.getByRole('link', { name: 'Message our team' })).toHaveAttribute('href', /^https:\/\/wa.me\/2348000000000\?text=/);
    await expect(footer.getByRole('link', { name: 'Message our alternate number' })).toHaveAttribute('href', /^https:\/\/wa.me\/2348000000001\?text=/);
    await expect(footer.locator('a[href^="tel:"]')).toHaveCount(2);
  } else {
    await expect(footer.locator('a[href*="wa.me"], a[href^="tel:"]')).toHaveCount(0);
  }
  await footer.screenshot({ path: `test-results/footer-${info.project.name}-desktop.png` });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    await footer.scrollIntoViewIfNeeded();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const links = await footer.locator('a').evaluateAll(nodes => nodes.map(node => ({ width: node.getBoundingClientRect().width, height: node.getBoundingClientRect().height })));
    expect(links.every(link => link.width > 0 && link.height >= 42)).toBe(true);
  }
  await footer.screenshot({ path: `test-results/footer-${info.project.name}-mobile.png` });
  await footer.getByRole('link', { name: 'Frequently asked questions' }).click();
  await expect(page).toHaveURL(/\/#faq$/);
  await expect(page.getByRole('heading', { name: 'A few helpful answers' })).toBeInViewport();
  await footer.getByRole('link', { name: 'Back to top' }).click();
  await expect(page).toHaveURL(/#main$/);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(150);
});
