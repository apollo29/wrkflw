import { expect, Page, test } from '@playwright/test';

/** «Meine Freigaben» in der Angular-Demo mit Ersatz-Backend; Regeln prüft `e2e-echt/approvals.spec.ts`. */
async function as(page: Page, person: string): Promise<void> {
  await page.goto('/freigaben');
  const select = page.getByRole('combobox', { name: 'Angemeldet als' });
  await Promise.all([page.waitForEvent('load'), select.selectOption(person)]);
  await expect(select).toHaveValue(person);
}

test('Freigaben: von der Liste zur Freigabe, freigeben, die nächste Stufe sieht den Entscheid', async ({
  page,
}) => {
  await as(page, 'leitung');
  const list = page.locator('wf-approvals');
  await expect(list.locator('[data-approval]')).toHaveCount(3);
  await expect(list.getByText('Überfällig')).toHaveCount(1);
  await list.locator('[data-approval]').first().click();
  await expect(page).toHaveURL('/freigaben/10');
  await page.getByRole('button', { name: 'Freigeben' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('textbox').fill('In Ordnung');
  await dialog.getByRole('button', { name: 'Freigeben' }).click();
  await expect(dialog).toHaveCount(0);
  await page.goBack();
  await expect(list.locator('[data-approval]')).toHaveCount(2);

  await as(page, 'finanzen');
  await list.locator('[data-approval]').click();
  await expect(page.getByText('In Ordnung')).toBeVisible();
});

test('Freigaben ohne Person: leere Liste mit Hinweis', async ({ page }) => {
  await page.goto('/freigaben');
  await expect(page.getByText('Zurzeit wartet nichts auf eine Freigabe.')).toBeVisible();
  await expect(page.getByText('Oben eine Person mit Rolle wählen')).toBeVisible();
});
