import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
const app = resolve('src/app');
test('the single app stylesheet has no legacy imports or unlayered component rules', () => {
  assert.deepEqual(readdirSync(app).filter(file => file.endsWith('.css')), ['globals.css']);
  const source = readFileSync(resolve(app, 'globals.css'), 'utf8');
  const imports = [...source.matchAll(/@import\s+['"]([^'"]+)/g)].map(match => match[1]);
  assert.ok(imports.includes('tailwindcss/utilities.css'));
  assert.ok(imports.some(file => file.endsWith('product-detail.utilities.css')));
  assert.ok(imports.some(file => file.endsWith('cart.utilities.css')));
  assert.ok(imports.every(file => file.startsWith('tailwindcss/') || file.startsWith('../styles/')));
});
test('Redux replaces the previous cart context and each component stays focused', () => {
  assert.equal(existsSync(resolve('src/components/cart-provider.tsx')), false);
  const files = readdirSync(resolve('src/components')).filter(file => file.endsWith('.tsx'));
  for (const file of files) {
    const source = readFileSync(resolve('src/components', file), 'utf8');
    assert.ok(!source.includes('createContext'), file);
    assert.ok(source.split('\n').length <= 300, file);
  }
  assert.ok(readFileSync(resolve('src/app/layout.tsx'), 'utf8').includes('StoreProvider'));
});
