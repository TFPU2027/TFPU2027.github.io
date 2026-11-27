import { test, expect, type Page } from '@playwright/test';
test('Drive submission can be reviewed and published without Storage or Functions', async ({
  browser,
}) => {
  test.skip(process.env.TEST_EMULATORS !== '1', 'Requires seeded emulators.');
  test.setTimeout(90000);
  const admin = await browser.newPage(),
    student = await browser.newPage(),
    assistant = await browser.newPage();
  const forbidden: string[] = [];
  for (const page of [admin, student, assistant])
    page.on('request', (request) => {
      if (
        /cloudfunctions.net|firebasestorage.googleapis.com|127.0.0.1:(5001|9199)/.test(
          request.url(),
        )
      )
        forbidden.push(request.url());
    });
  async function login(page: Page, email: string) {
    await page.goto('/#/login');
    await page.getByLabel('E-pošta', { exact: true }).fill(email);
    await page.getByLabel('Lozinka', { exact: true }).fill('EmulatorOnly!2026');
    await page.getByRole('button', { name: 'Prijavi se' }).click();
    await expect(
      page.getByRole('heading', { name: 'Prototipno 3D modeliranje', exact: true }),
    ).toBeVisible();
  }
  await login(admin, 'admin@example.test');
  await admin.goto('/#/manage');
  await admin.getByLabel('Vrsta sadržaja').selectOption('assignment');
  await admin.getByRole('button', { name: 'Dodaj zadatak' }).click();
  const title = `Drive provjera ${Date.now()}`;
  await admin.getByLabel('Naslov', { exact: true }).fill(title);
  await admin.getByLabel('Rok predaje').fill(`${new Date().getFullYear() + 1}-12-01T12:00`);
  await admin.getByLabel('Objavljeno studentima').check();
  await admin.getByRole('button', { name: 'Spremi sadržaj' }).click();
  await expect(admin.getByRole('dialog')).not.toBeVisible();
  await login(student, 'student@example.test');
  await student.goto('/#/assignments');
  await student.getByRole('link', { name: new RegExp(title) }).click();
  await expect(student.locator('input[type=file]')).toHaveCount(0);
  await student.getByLabel('Komentar', { exact: true }).fill('Rad je podijeljen s nastavnikom.');
  const url = 'https://drive.google.com/file/d/emulator-test/view';
  await student.getByLabel('Poveznica na rad na Google Disku').fill(url);
  await student.getByRole('button', { name: 'Predaj rad', exact: true }).click();
  await expect(student.getByRole('heading', { name: 'Rad je predan' })).toBeVisible();
  await expect(student.getByRole('link', { name: 'Otvori rad na Google Disku' })).toHaveAttribute(
    'href',
    url,
  );
  await login(assistant, 'assistant@example.test');
  await assistant.goto('/#/review');
  await assistant.getByRole('button').filter({ hasText: title }).click();
  await expect(assistant.getByRole('link', { name: 'Otvori rad na Google Disku' })).toHaveAttribute(
    'href',
    url,
  );
  await assistant.getByLabel('Bodovi', { exact: true }).fill('85');
  await assistant
    .getByLabel('Povratne informacije', { exact: true })
    .fill('Drive predaja uspješno pregledana.');
  await assistant.getByLabel('Objavi studentu').check();
  await assistant.getByRole('button', { name: 'Spremi ocjenjivanje' }).click();
  await expect(assistant.getByRole('status').filter({ hasText: 'spremljen' })).toBeVisible();
  await student.goto('/#/grades');
  await expect(student.getByRole('heading', { name: title, exact: true })).toBeVisible();
  await expect(student.getByText('85 / 100', { exact: true })).toBeVisible();
  expect(forbidden).toEqual([]);
  await Promise.all([admin.close(), student.close(), assistant.close()]);
});
