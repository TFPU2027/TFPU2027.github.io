import { test, expect } from '@playwright/test';
import { PerspectiveCamera, Vector3 } from 'three';
test('small 3D exercise supports editing shapes and reset on desktop and mobile', async ({
  page,
}) => {
  test.skip(process.env.TEST_EMULATORS !== '1', 'Requires seeded emulators.');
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
  const objects = page.getByRole('combobox', { name: 'Objekt', exact: true });
  await expect(objects).toHaveValue('initial');
  await expect(page.locator('.exercise canvas')).toBeVisible();
  // Drag the Y handle through the real canvas and verify the committed transform.
  await page.locator('.exercise canvas').scrollIntoViewIfNeeded();
  const rect = (await page.locator('.exercise canvas').boundingBox())!;
  const camera = new PerspectiveCamera(45, rect.width / rect.height, 0.1, 1000);
  camera.position.set(6, 5, 8);
  camera.lookAt(1, 0.5, 0);
  camera.updateMatrixWorld();
  const point = new Vector3(0, 1.25, 0).project(camera);
  const x = rect.x + ((point.x + 1) * rect.width) / 2;
  const y = rect.y + ((1 - point.y) * rect.height) / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 45, { steps: 12 });
  await page.mouse.up();
  await expect(page.getByRole('spinbutton', { name: 'Položaj Y', exact: true })).not.toHaveValue(
    '0.5',
  );
  await page.getByRole('button', { name: 'Vrati na početak', exact: true }).click();

  await page.getByRole('button', { name: '+ Kugla', exact: true }).click();
  await page.getByRole('button', { name: '+ Cilindar', exact: true }).click();
  await page.getByRole('button', { name: '+ Kocka', exact: true }).click();
  await expect(objects.locator('option')).toHaveCount(5);
  await objects.selectOption({ label: 'Kugla 2' });
  for (const [label, value] of [
    ['Položaj X', '2.5'],
    ['Rotacija Y', '45'],
    ['Veličina Z', '2'],
  ]) {
    const input = page.getByRole('spinbutton', { name: label, exact: true });
    await input.fill(value);
    await input.press('Tab');
    await expect(page.getByRole('spinbutton', { name: label, exact: true })).toHaveValue(value);
  }
  await page.getByLabel('Boja oblika').fill('#ff0000');
  await objects.selectOption({ label: 'Kocka 1' });
  await objects.selectOption({ label: 'Kugla 2' });
  await expect(page.getByRole('spinbutton', { name: 'Položaj X', exact: true })).toHaveValue('2.5');
  await expect(page.getByLabel('Boja oblika')).toHaveValue('#ff0000');
  await page.getByRole('button', { name: 'Rotiraj', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Rotiraj', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.screenshot({ path: 'test-results/exercise-desktop.png', fullPage: true });
  await page.getByRole('button', { name: 'Pregled modela', exact: true }).click();
  await expect(page.locator('.exercise canvas')).toHaveCount(0);
  await page.getByRole('button', { name: 'Vježba oblikovanja', exact: true }).click();
  await expect(page.getByLabel('Boja oblika')).toHaveValue('#ff0000');
  await page.getByRole('button', { name: 'Izbriši objekt', exact: true }).click();
  await expect(objects.locator('option')).toHaveCount(4);
  await page.getByRole('button', { name: 'Vrati na početak', exact: true }).click();
  await expect(objects.locator('option')).toHaveCount(2);
  await expect(page.getByRole('spinbutton', { name: 'Položaj X', exact: true })).toHaveValue('0');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'test-results/exercise-mobile.png', fullPage: true });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Izbriši objekt', exact: true }).click();
  await expect(page.getByText('Dodaj oblik za početak vježbe.')).toBeVisible();
  await page.getByRole('button', { name: '+ Kocka', exact: true }).click();
  await expect(page.getByRole('spinbutton', { name: 'Veličina X', exact: true })).toHaveValue('1');
  expect(errors).toEqual([]);
});
