import { test, expect } from '@playwright/test';
test('login, registration and recovery are accessible', async ({ page }) => {
  await page.goto('/#/login');
  await expect(page.getByRole('heading', { name: 'Dobro došli u svoj prostor.' })).toBeVisible();
  await page.getByLabel('Lozinka', { exact: true }).fill('example-password');
  await page.getByRole('button', { name: 'Prikaži lozinku' }).click();
  await expect(page.getByLabel('Lozinka', { exact: true })).toHaveAttribute('type', 'text');
  await page.getByRole('link', { name: 'Nemate račun? Registrirajte se' }).click();
  await expect(page.getByRole('heading', { name: 'Pridružite se kolegiju' })).toBeVisible();
  await page.getByRole('link', { name: 'Zaboravljena lozinka?' }).click();
  await expect(page.getByRole('button', { name: 'Pošalji poveznicu' })).toBeVisible();
});
for (const width of [360, 390, 768, 1024, 1440, 1920])
  test(`login fits viewport ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/#/login');
    await expect(page.getByRole('button', { name: 'Prijavi se' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({ path: `test-results/login-${width}.png`, fullPage: true });
  });
test('default theme is light regardless of OS', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/#/login');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.evaluate(() => localStorage.setItem('theme', 'dark'));
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.screenshot({ path: 'test-results/login-dark.png', fullPage: true });
});
test('private route returns anonymous visitors to login', async ({ page }) => {
  await page.goto('/#/admin/users');
  await expect(page.getByRole('button', { name: 'Prijavi se' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Korisnici i odobrenja' })).not.toBeVisible();
});
test.describe('seeded emulator workflows', () => {
  test.setTimeout(90000);
  test.skip(process.env.TEST_EMULATORS !== '1', 'Requires seeded Firebase emulators.');
  test('registration needs no email confirmation and never returns to the form', async ({
    page,
  }) => {
    await page.goto('/#/register');
    await page.getByLabel('Ime', { exact: true }).fill('Novi');
    await page.getByLabel('Prezime', { exact: true }).fill('Student');
    await page
      .getByLabel('E-pošta', { exact: true })
      .fill(`registration-${Date.now()}@example.test`);
    await page.getByLabel('Lozinka', { exact: true }).fill('EmulatorOnly!2026');
    await page.getByRole('button', { name: 'Kreiraj račun' }).click();
    await expect(page.getByRole('heading', { name: 'Vaš račun čeka odobrenje' })).toBeVisible({
      timeout: 20000,
    });
    await expect(page.getByRole('button', { name: 'Pošalji potvrdu e-pošte' })).toHaveCount(0);
    await expect(page.getByLabel('Ime', { exact: true })).toHaveCount(0);
  });
  test('profile creation failure preserves registration details for retry', async ({ page }) => {
    let failed = false;
    await page.route('**/europe-west1/createProfile', async (route) => {
      if (route.request().method() === 'POST' && !failed) {
        failed = true;
        await route.fulfill({
          status: 503,
          contentType: 'application/json',
          headers: { 'access-control-allow-origin': '*' },
          body: JSON.stringify({ error: { status: 'UNAVAILABLE', message: 'Test interruption' } }),
        });
      } else await route.continue();
    });
    await page.goto('/#/register');
    await page.getByLabel('Ime', { exact: true }).fill('Sačuvano');
    await page.getByLabel('Prezime', { exact: true }).fill('Prezime');
    await page.getByLabel('E-pošta', { exact: true }).fill(`retry-${Date.now()}@example.test`);
    await page.getByLabel('Lozinka', { exact: true }).fill('EmulatorOnly!2026');
    await page.getByRole('button', { name: 'Kreiraj račun' }).click();
    await expect(
      page.getByRole('heading', { name: 'Račun je izrađen. Profil trenutačno nije dostupan.' }),
    ).toBeVisible();
    await expect(page.getByLabel('Ime', { exact: true })).toHaveCount(0);
    await page.getByRole('button', { name: 'Pokušaj ponovno', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Vaš račun čeka odobrenje' })).toBeVisible();
  });
  test('approved student can learn, use the studio and change theme', async ({ page }) => {
    await page.goto('/#/login');
    await page.getByLabel('E-pošta', { exact: true }).fill('student@example.test');
    await page.getByLabel('Lozinka', { exact: true }).fill('EmulatorOnly!2026');
    await page.getByRole('button', { name: 'Prijavi se' }).click();
    await expect(
      page.getByRole('heading', { name: 'Prototipno 3D modeliranje', exact: true }),
    ).toBeVisible({ timeout: 30000 });
    await page.screenshot({ path: 'test-results/student-dashboard.png', fullPage: true });
    await page.goto('/#/materials');
    await page.getByRole('link', { name: /01.*Poglavlje 1/ }).click();
    await page.getByRole('link', { name: /Kompletna prezentacija/ }).click();
    await page.getByRole('button', { name: /Označi kao dovršeno|Označeno kao dovršeno/ }).click();
    await expect(
      page
        .getByRole('status')
        .filter({ hasText: 'Napredak je spremljen.' })
        .or(page.getByRole('status').filter({ hasText: 'nedovršen' })),
    ).toBeVisible();
    await page.goto('/#/studio');
    await expect(page.getByRole('heading', { name: '3D studio' })).toBeVisible();
    await page.locator('input[type=file]').setInputFiles({
      name: 'triangle.stl',
      mimeType: 'application/octet-stream',
      buffer: Buffer.from(
        'solid t\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0\nendloop\nendfacet\nendsolid t',
      ),
    });
    await expect(page.getByText(/3 vrhova/)).toBeVisible();
    await page.screenshot({ path: 'test-results/studio.png', fullPage: true });
    await page.goto('/#/settings');
    await page.getByRole('combobox', { name: 'Tema', exact: true }).selectOption('dark');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.goto('/#/materials');
    await page.screenshot({ path: 'test-results/materials-dark.png', fullPage: true });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/#/');
    await expect(page.getByRole('navigation', { name: 'Mobilna navigacija' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.screenshot({ path: 'test-results/student-mobile.png', fullPage: true });
  });
  test('pending user sees only approval gate', async ({ page }) => {
    await page.goto('/#/login');
    await page.getByLabel('E-pošta', { exact: true }).fill('pending@example.test');
    await page.getByLabel('Lozinka', { exact: true }).fill('EmulatorOnly!2026');
    await page.getByRole('button', { name: 'Prijavi se' }).click();
    await expect(page.getByRole('heading', { name: 'Vaš račun čeka odobrenje' })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Glavna navigacija' })).not.toBeVisible();
  });
  test('administrator can create draft and publish content', async ({ page }) => {
    await page.goto('/#/login');
    await page.getByLabel('E-pošta', { exact: true }).fill('admin@example.test');
    await page.getByLabel('Lozinka', { exact: true }).fill('EmulatorOnly!2026');
    await page.getByRole('button', { name: 'Prijavi se' }).click();
    await expect(
      page.getByRole('heading', { name: 'Prototipno 3D modeliranje', exact: true }),
    ).toBeVisible({ timeout: 30000 });
    await page.goto('/#/manage');
    await page.getByLabel('Vrsta sadržaja').selectOption('announcement');
    await page.getByRole('button', { name: 'Dodaj obavijest' }).click();
    await page.getByLabel('Naslov', { exact: true }).fill('Testna obavijest iz emulatora');
    await page.getByLabel('Opis / sadržaj').fill('Isključivo testni zapis.');
    await page.getByLabel('Objavljeno studentima').check();
    await page.getByRole('button', { name: 'Spremi sadržaj' }).click();
    await expect(page.getByRole('dialog')).not.toBeVisible();
    await expect(
      page.getByRole('heading', { name: 'Testna obavijest iz emulatora' }).last(),
    ).toBeVisible();
  });
});
