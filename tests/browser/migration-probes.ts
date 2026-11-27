import { expect, type Page, type TestInfo } from '@playwright/test';
import { mkdirSync, existsSync, writeFileSync, readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import pixelmatch from 'pixelmatch';

/** Persistent, ignored baselines survive fresh build and test-results cleanup. */
export async function checkSurface(page: Page, info: TestInfo, name: string) {
  const directory = '.migration-baselines';
  mkdirSync(directory, { recursive: true });
  const path = `${directory}/${info.project.name}-${name}.png`;
  await page.evaluate(async () => {
    await document.fonts.ready;
    const images = [...document.images];
    images.forEach(image => image.loading = 'eager');
    await Promise.all(images.map(image => image.decode().catch(() => undefined)));
  });
  const buffer = await page.screenshot({ caret: 'initial', fullPage: true, animations: 'disabled',
    mask: [page.locator('nextjs-portal')], style: '* { caret-color: transparent !important; }' });
  mkdirSync('.migration-current', { recursive: true });
  writeFileSync(`.migration-current/${info.project.name}-${name}.png`, buffer);
  await info.attach(name, { body: buffer, contentType: 'image/png' });
  if (process.env.MIGRATION_BASELINE === '1') { writeFileSync(path, buffer); return; }
  if (process.env.MIGRATION_COMPARE !== '1') return;
  if (!existsSync(path)) throw new Error(`Missing migration baseline ${path}`);
  const before = PNG.sync.read(readFileSync(path));
  const after = PNG.sync.read(buffer);
  expect(after.width, name).toBe(before.width);
  expect(after.height, name).toBe(before.height);
  const diff = new PNG({ width: before.width, height: before.height });
  const changed = pixelmatch(before.data, after.data, diff.data, before.width, before.height, { threshold: .15 });
  await info.attach(`${name}-diff`, { body: PNG.sync.write(diff), contentType: 'image/png' });
  expect(changed / (before.width * before.height), `${name} visual drift`).toBeLessThan(.002);
}
