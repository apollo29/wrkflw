import { expect, test } from '@playwright/test';

/** Reiter «Veröffentlichungen» in der Angular-Demo; die Anzeige ist `<wf-publication-manager>`. */
test('Veröffentlichung anlegen, Adresse der Seite folgt, Verlassen fragt nach', async ({
  page,
}) => {
  await page.goto('/admin/oeffentlich');
  await page.getByRole('button', { name: '+ Veröffentlichung' }).click();
  await page.getByRole('textbox', { name: 'Name' }).fill('antrag-online');
  await page.getByRole('combobox', { name: 'Workflow' }).selectOption('antrag-pruefung');
  await page.getByRole('checkbox', { name: 'Aus Adresse erlaubt' }).check();
  await page.getByRole('button', { name: 'Speichern' }).click();
  await expect(page.getByText('Gespeichert: antrag-online.')).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/oeffentlich\?name=antrag-online$/);
  await expect(page.getByRole('textbox', { name: 'Adresse', exact: true })).toHaveValue(
    'https://demo.example.org/w/antrag-online',
  );

  await page.getByRole('textbox', { name: 'Titel' }).fill('Antrag');
  await page.getByRole('link', { name: 'Vorlagen' }).click();
  await page.getByRole('button', { name: 'Speichern und verlassen' }).click();
  await expect(page).toHaveURL(/\/admin\/vorlagen/);
  await page.goto('/admin/oeffentlich?name=antrag-online');
  await expect(page.getByRole('textbox', { name: 'Titel' })).toHaveValue('Antrag');
});
