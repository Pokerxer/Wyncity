import { expect, type Page } from '@playwright/test';
export async function searchBottles(page: Page, query: string) {
  await page.getByRole('button', { name: 'Open search', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Search the collection', exact: true });
  await dialog.getByRole('searchbox').fill(query);
  await dialog.getByRole('button', { name: 'Search bottles', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect.poll(() => new URL(page.url()).searchParams.get('q') || '').toBe(query.trim());
}
