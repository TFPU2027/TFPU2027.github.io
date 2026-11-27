import { test, expect } from '@playwright/test';
test('reference practice compares a constructed bridge and invalidates stale scores', async ({
  page,
}) => {
  test.skip(process.env.TEST_EMULATORS !== '1', 'Requires seeded emulators.');
  test.setTimeout(60000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/#/login');
  await page.getByLabel('E-pošta', { exact: true }).fill('student@example.test');
  await page.getByLabel('Lozinka', { exact: true }).fill('EmulatorOnly!2026');
  await page.getByRole('button', { name: 'Prijavi se' }).click();
  await expect(
    page.getByRole('heading', { name: 'Prototipno 3D modeliranje', exact: true }),
  ).toBeVisible();
  await page.goto('/#/studio');
  await page.getByRole('button', { name: 'Pregled modela', exact: true }).click();
  await expect(page.locator('.challenge-preview canvas')).toBeVisible();
  await page.getByText('Pomoć: dimenzije i položaji', { exact: true }).click();
  await expect(page.getByRole('cell', { name: 'Lijevi stup', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Započni slagati', exact: true }).click();
  await page.getByRole('button', { name: 'Provjeri sličnost', exact: true }).click();
  const progress = page.getByRole('progressbar', { name: 'Sličnost s predloškom' });
  expect(Number(await progress.getAttribute('value'))).toBeLessThan(50);
  async function set(label: string, value: number) {
    const input = page.getByRole('spinbutton', { name: label, exact: true });
    await input.fill(String(value));
    await input.press('Enter');
  }
  await set('Položaj X', -1.5);
  await set('Položaj Y', 1);
  await set('Veličina Y', 2);
  await expect(progress).toHaveCount(0);
  await page.getByRole('button', { name: '+ Kocka', exact: true }).click();
  await set('Položaj X', 1.5);
  await set('Položaj Y', 1);
  await set('Veličina Y', 2);
  await page.getByRole('button', { name: '+ Kocka', exact: true }).click();
  await set('Položaj X', 0);
  await set('Položaj Y', 2.25);
  await set('Veličina X', 4);
  await set('Veličina Y', 0.5);
  await page.getByRole('button', { name: 'Provjeri sličnost', exact: true }).click();
  await expect(progress).toHaveAttribute('value', '100');
  await page.getByLabel('Obris predloška', { exact: true }).check();
  await page.screenshot({ path: 'test-results/challenge-complete.png', fullPage: true });
  await set('Položaj X', 3);
  await expect(progress).toHaveCount(0);
  await page.getByRole('button', { name: 'Provjeri sličnost', exact: true }).click();
  expect(Number(await progress.getAttribute('value'))).toBeLessThan(90);
  await page.getByRole('combobox', { name: 'Vježba', exact: true }).selectOption('snowman');
  await expect(progress).toHaveCount(0);
  await page.getByRole('button', { name: 'Pregled modela', exact: true }).click();
  await expect(page.getByText('Snjegović', { exact: true }).last()).toBeVisible();
  await page.getByRole('combobox', { name: 'Vježba', exact: true }).selectOption('');
  await expect(page.getByRole('button', { name: 'Provjeri sličnost', exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
});
