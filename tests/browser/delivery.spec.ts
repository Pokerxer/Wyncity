import { test, expect, type Page } from '@playwright/test';
const controls = 'http://127.0.0.1:3004/test/delivery';
async function checkout(page: Page) {
  await page.goto('/product/000000000000000000000026');
  await page
    .getByRole('button', { name: 'Add Live Bottle 26 to cart' })
    .click();
  await page.goto('/checkout');
  await page.getByRole('radio', { name: /Delivery/ }).check();
  await page.getByLabel('I confirm I am 18 or over.').check();
}
async function state(page: Page, name: string) {
  await page.getByRole('combobox', { name: 'State', exact: true }).fill(name);
  await page
    .getByRole('option', {
      name: name === 'FCT' ? 'FCT · Abuja' : name,
      exact: true,
    })
    .click();
}
test.beforeEach(async ({ request, page }) => {
  const login = await page.request.post('/api/auth/sign-in', {
    headers: { Origin: 'http://localhost:3005' },
    data: { email: 'ada@example.com', password: 'Bottle123!' },
  });
  expect(login.status()).toBe(200);
  await request.get(controls + '?reset=1');
  await request.get('http://127.0.0.1:3004/test/checkout?reset=1');
});
test('state and LGA dropdowns search, select by keyboard and reset dependent delivery totals', async ({
  page,
}) => {
  await checkout(page);
  await page.getByLabel('Street address').fill('Manual address');
  await page.getByLabel('City', { exact: true }).fill('Abuja');
  const select = page.getByRole('combobox', { name: 'State', exact: true });
  await select.fill('not a state');
  await expect(page.getByText('No matching areas')).toBeVisible();
  await select.fill('FCT');
  await select.press('Enter');
  const lga = page.getByRole('combobox', {
    name: 'Local Government Area (LGA)',
  });
  await expect(lga).toBeEnabled();
  await lga.fill('Municipal');
  await lga.press('Enter');
  await expect(lga).toHaveValue('Municipal Area Council');
  await page.getByRole('button', { name: 'Update total' }).click();
  await expect(
    page.getByText('Confirmed total', { exact: true }),
  ).toBeVisible();
  await state(page, 'Lagos');
  await expect(lga).toHaveValue('');
  await expect(
    page.getByText('Estimated total', { exact: true }),
  ).toBeVisible();
  await expect(lga).toBeEnabled();
  await lga.fill('Ike');
  await expect(
    page.getByRole('option', { name: 'Ikeja', exact: true }),
  ).toBeVisible();
  await lga.press('Escape');
  await expect(
    page.getByRole('listbox', { name: 'Local Government Area (LGA) options' }),
  ).toHaveCount(0);
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await select.fill('F');
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await select.press('Escape');
  }
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({
    path: 'test-results/delivery-mobile.png',
    fullPage: true,
  });
});
test('address search, map click, marker drag and GPS synchronize validated delivery coordinates', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 9.07, longitude: 7.4 });
  await checkout(page);
  await page.getByLabel('Street address').fill('City Road');
  await page.getByRole('option', { name: /12 City Road/ }).click();
  await expect(page.getByLabel('City', { exact: true })).toHaveValue('Abuja');
  await expect(
    page.getByRole('combobox', { name: 'State', exact: true }),
  ).toHaveValue('FCT · Abuja');
  await expect(
    page.getByRole('button', { name: 'Move delivery pin' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Move delivery pin' }).click();
  await expect(page.locator('input[name=latitude]')).toHaveValue('9.09');
  await page.getByRole('button', { name: 'Select map location' }).click();
  await expect(page.locator('input[name=latitude]')).toHaveValue('9.08');
  await page.getByRole('button', { name: /Use my location/ }).click();
  await expect(page.locator('input[name=latitude]')).toHaveValue('9.07');
  const lga = page.getByRole('combobox', {
    name: 'Local Government Area (LGA)',
  });
  await lga.fill('Municipal');
  await lga.press('Enter');
  const request = page.waitForRequest((request) =>
    request.url().endsWith('/api/quote'),
  );
  await page.getByRole('button', { name: 'Update total' }).click();
  const body = (await request).postDataJSON();
  expect(body.shipping.coordinates).toEqual({ latitude: 9.07, longitude: 7.4 });
  expect(body.shipping.lga).toBe('Municipal Area Council');
  await expect(
    page.getByText('Confirmed total', { exact: true }),
  ).toBeVisible();
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({
    path: 'test-results/delivery-desktop.png',
    fullPage: true,
  });
});
test('unavailable maps and address lookup keep manual delivery checkout usable', async ({
  page,
}) => {
  await page.request.get(controls + '?fail=1');
  await checkout(page);
  await expect(
    page.getByText(
      'The map could not load. You can still enter your address manually.',
    ),
  ).toBeVisible();
  await page.getByLabel('Street address').fill('12 Manual Road');
  await page.getByLabel('City', { exact: true }).fill('Abuja');
  await state(page, 'FCT');
  await page.getByRole('button', { name: 'Update total' }).click();
  await expect(
    page.getByText('Confirmed total', { exact: true }),
  ).toBeVisible();
  const rejected = await page.request.get('/api/delivery/reverse?lat=91&lon=7');
  expect(rejected.status()).toBe(400);
  const unknown = await page.request.get('/api/delivery/anything');
  expect(unknown.status()).toBe(404);
});
test('late reverse geocoding cannot overwrite a manually edited delivery address', async ({
  page,
}) => {
  await checkout(page);
  await page.request.get(controls + '?reverseDelay=1200');
  const request = page.waitForRequest((request) =>
    request.url().includes('/api/delivery/reverse'),
  );
  await page.getByRole('button', { name: 'Select map location' }).click();
  await request;
  await page.getByLabel('Street address').fill('My edited address');
  await expect(page.getByText('Finding the address…')).toHaveCount(0);
  await page.waitForResponse((response) =>
    response.url().includes('/api/delivery/reverse'),
  );
  await expect(page.getByLabel('Street address')).toHaveValue(
    'My edited address',
  );
  await expect(page.locator('input[name=latitude]')).toHaveValue('');
});

test('a pending location lookup cannot start checkout with the previous address', async ({
  page,
}) => {
  await checkout(page);
  await page.getByLabel('Street address').fill('Previous address');
  await page.getByLabel('City', { exact: true }).fill('Abuja');
  await state(page, 'FCT');
  await page.request.get(controls + '?reverseDelay=1600');
  const started = page.waitForRequest((request) =>
    request.url().includes('/api/delivery/reverse'),
  );
  await page.getByRole('button', { name: 'Select map location' }).click();
  await started;
  await page.getByRole('button', { name: 'Update total' }).click();
  await expect(
    page.getByText(
      'Wait for the location lookup to finish, or edit the address manually.',
      { exact: true },
    ),
  ).toBeVisible();
  await expect(page.getByText('Confirmed total', { exact: true })).toHaveCount(
    0,
  );
});

test('selected-address details must finish before quoting even after focus moves to the summary', async ({
  page,
}) => {
  await checkout(page);
  await page.getByLabel('City', { exact: true }).fill('Abuja');
  await state(page, 'FCT');
  await page.request.get(controls + '?detailsDelay=1600');
  await page.getByLabel('Street address').fill('City Road');
  const started = page.waitForRequest((request) =>
    request.url().includes('/api/delivery/details'),
  );
  const completed = page.waitForResponse((response) =>
    response.url().includes('/api/delivery/details'),
  );
  await page.getByRole('option', { name: /12 City Road/ }).click();
  await started;
  await page.getByRole('button', { name: 'Update total' }).click();
  await expect(
    page.getByText(
      'Wait for the location lookup to finish, or edit the address manually.',
      { exact: true },
    ),
  ).toBeVisible();
  await expect(page.getByText('Confirmed total', { exact: true })).toHaveCount(
    0,
  );
  await completed;
  await expect(page.locator('input[name=latitude]')).toHaveValue('9.0765');
});

test('late address details cannot overwrite a manually edited city', async ({
  page,
}) => {
  await checkout(page);
  await page.request.get(controls + '?detailsDelay=1600');
  await page.getByLabel('Street address').fill('City Road');
  const started = page.waitForRequest((request) =>
    request.url().includes('/api/delivery/details'),
  );
  const completed = page.waitForResponse((response) =>
    response.url().includes('/api/delivery/details'),
  );
  await page.getByRole('option', { name: /12 City Road/ }).click();
  await started;
  await page.getByLabel('City', { exact: true }).fill('My chosen city');
  await completed;
  await expect(page.getByLabel('City', { exact: true })).toHaveValue(
    'My chosen city',
  );
  await expect(page.locator('input[name=latitude]')).toHaveValue('');
});

test('checkout explains road distance and area-estimate delivery fees', async ({
  page,
}) => {
  await checkout(page);
  await page.getByLabel('Street address').fill('12 Road');
  await page.getByLabel('City', { exact: true }).fill('Abuja');
  await state(page, 'FCT');
  let road = true;
  await page.route('**/api/quote', async (route) => {
    const response = await route.fetch();
    const data = await response.json();
    data.shippingFee = road ? 4000 : 2500;
    data.total = data.subtotal + data.shippingFee;
    data.shipping = {
      fee: data.shippingFee,
      source: road ? 'google' : 'zone',
      distanceKm: road ? 10 : undefined,
      deliveryDaysMin: 1,
      deliveryDaysMax: 2,
    };
    await route.fulfill({ response, json: data });
  });
  await page.getByRole('button', { name: 'Update total' }).click();
  await expect(page.getByText(/10 km by road from the store/)).toBeVisible();
  road = false;
  await page.getByRole('button', { name: 'Update total' }).click();
  await expect(page.getByText(/Area estimate/)).toBeVisible();
  await page.unrouteAll({ behavior: 'wait' });
});

test('selecting an address automatically confirms the server delivery total', async ({
  page,
}) => {
  await checkout(page);
  await page.getByLabel('Street address').fill('City Road');
  await page.getByRole('option', { name: /12 City Road/ }).click();
  await expect(
    page.getByText('Confirmed total', { exact: true }),
  ).toBeVisible();
  await expect(
    page
      .getByRole('region', { name: 'Order summary' })
      .or(page.getByRole('complementary', { name: 'Order summary' })),
  ).toContainText('₦5,000.00');
  await page.getByRole('button', { name: 'Select map location' }).click();
  await expect(
    page.getByText('Confirmed total', { exact: true }),
  ).toBeVisible();
});

test('editing an address cancels a delayed automatic total', async ({
  page,
}) => {
  await checkout(page);
  await page.request.get('http://127.0.0.1:3004/test/checkout?delay=1600');
  await page.getByLabel('Street address').fill('City Road');
  const started = page.waitForRequest((request) =>
    request.url().endsWith('/api/quote'),
  );
  await page.getByRole('option', { name: /12 City Road/ }).click();
  await started;
  await expect(
    page.getByText('Updating delivery and total…', { exact: true }),
  ).toBeVisible();
  await page.getByLabel('Street address').fill('');
  await page.waitForTimeout(2000);
  await expect(page.getByText('Confirmed total', { exact: true })).toHaveCount(
    0,
  );
  await expect(
    page.getByText('Estimated total', { exact: true }),
  ).toBeVisible();
});
