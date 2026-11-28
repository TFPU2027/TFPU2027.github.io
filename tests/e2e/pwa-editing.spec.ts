import { test, expect, type Page } from '@playwright/test';
test('installation control offers instructions and uses the native prompt once', async ({
  page,
}) => {
  await page.goto('/#/login');
  const install = page.getByRole('button', { name: 'Instaliraj aplikaciju', exact: true });
  await expect(install).toBeVisible();
  await install.click();
  await expect(page.getByRole('dialog', { name: 'Instaliraj aplikaciju' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.evaluate(() => {
    const e = new Event('beforeinstallprompt', { cancelable: true });
    Object.assign(e, {
      prompt: async () => {
        document.documentElement.dataset.promptCount = String(
          Number(document.documentElement.dataset.promptCount || 0) + 1,
        );
      },
      userChoice: Promise.resolve({ outcome: 'dismissed' }),
    });
    window.dispatchEvent(e);
  });
  await install.click();
  await expect(page.locator('html')).toHaveAttribute('data-prompt-count', '1');
  await install.click();
  await expect(page.getByRole('dialog', { name: 'Instaliraj aplikaciju' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('data-prompt-count', '1');
  await page.evaluate(() => window.dispatchEvent(new Event('appinstalled')));
  await expect(install).toHaveCount(0);
});
test('admin text and Drive changes appear for students after refresh', async ({ browser }) => {
  test.skip(process.env.TEST_EMULATORS !== '1', 'Requires seeded emulators.');
  test.setTimeout(90000);
  const admin = await browser.newPage(),
    student = await browser.newPage();
  async function login(page: Page, email: string) {
    await page.goto('/#/login');
    await page.getByLabel('E-pošta', { exact: true }).fill(email);
    await page.getByLabel('Lozinka', { exact: true }).fill('EmulatorOnly!2026');
    await page.getByRole('button', { name: 'Prijavi se' }).click();
    await expect(page.getByRole('link', { name: 'Materijali', exact: true }).first()).toBeVisible();
  }
  await login(admin, 'admin@example.test');
  await login(student, 'student@example.test');
  await admin.getByRole('link', { name: 'Uredi podatke predmeta', exact: true }).click();
  await admin.locator('button.list-row').first().click();
  const title = `Predmet – izmjena ${Date.now()}`;
  await admin.getByLabel('Naziv', { exact: true }).fill(title);
  await admin
    .getByLabel('Cilj / opis', { exact: true })
    .fill('Zajednički opis predmeta iz administratorskog uređivanja.');
  await admin.getByRole('button', { name: 'Spremi kolegij' }).click();
  await expect(admin.getByRole('dialog')).not.toBeVisible();
  await student.reload();
  await expect(student.getByRole('heading', { name: title, exact: true })).toBeVisible();
  await student.goto('/#/materials');
  await expect(student.getByRole('link', { name: 'Uredi sadržaj', exact: true })).toHaveCount(0);
  await student.getByText('Cilj kolegija i ishodi učenja', { exact: true }).click();
  await expect(
    student.getByText('Zajednički opis predmeta iz administratorskog uređivanja.', { exact: true }),
  ).toBeVisible();
  await student.getByRole('link', { name: /01.*Poglavlje 1/ }).click();
  await student.locator('a.material-row').first().click();
  await expect(student.getByRole('link', { name: 'Otvori materijal', exact: true })).toBeVisible();
  await admin.goto(student.url());
  await admin.getByRole('link', { name: 'Uredi sadržaj', exact: true }).click();
  const materialTitle = `Materijal – izmjena ${Date.now()}`;
  const link = 'https://drive.google.com/file/d/shared-edit-test/view';
  await admin.getByLabel('Naslov', { exact: true }).fill(materialTitle);
  await admin
    .getByRole('textbox', { name: 'Opis / sadržaj', exact: true })
    .fill('Novi opis koji student odmah vidi.');
  await admin.getByLabel('Datoteka / Google Disk poveznica', { exact: true }).fill(link);
  await admin.getByRole('button', { name: 'Spremi sadržaj', exact: true }).click();
  await expect(admin.getByRole('dialog')).not.toBeVisible();
  await student.reload();
  await expect(student.getByRole('heading', { name: materialTitle, exact: true })).toBeVisible();
  await expect(
    student.getByText('Novi opis koji student odmah vidi.', { exact: true }),
  ).toBeVisible();
  await expect(
    student.getByRole('link', { name: 'Otvori materijal', exact: true }),
  ).toHaveAttribute('href', link);
  await student.setViewportSize({ width: 390, height: 844 });
  await student.screenshot({ path: 'test-results/shared-content-mobile.png', fullPage: true });
  await admin.getByRole('button').filter({ hasText: materialTitle }).click();
  await admin.getByLabel('Objavljeno studentima').uncheck();
  await admin.getByRole('button', { name: 'Spremi sadržaj', exact: true }).click();
  await student.reload();
  await expect(student.getByText('Materijal nije dostupan.', { exact: true })).toBeVisible();
  await Promise.all([admin.close(), student.close()]);
});
