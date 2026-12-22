import { expect, Locator, Page } from '@playwright/test';

export const EDITOR = '/admin/workflows/antrag-pruefung';

/** Kennungen von `<wf-editor>`; Playwright sucht auch im Shadow DOM. */
export const version = (page: Page): Locator => page.locator('wf-editor #title .pill');
export const step = (page: Page, name: string): Locator => page.locator(`[data-step="${name}"]`);
export const select = (page: Page, name: string): Promise<void> =>
  step(page, name).locator('.open').click();
export const tile = (page: Page, name: string): Locator =>
  page.locator('wf-editor .frame .tile', { hasText: name });
export const addStep = (page: Page, kind: string): Promise<void> =>
  page.locator(`.add-step[data-kind="${kind}"]`).click();
export const lanes = (page: Page): Locator => page.locator('[data-lane]');
export const stepName = (page: Page): Locator => page.locator('#step-name');
export const issues = (page: Page): Locator =>
  page.getByRole('list', { name: 'Hinweise zu diesem Schritt' });
export const message = (page: Page): Locator => page.locator('wf-editor .message');
export const dirty = (page: Page): Locator =>
  page.locator('wf-editor').getByText('Ungespeicherte Änderungen', { exact: true });
export const save = (page: Page): Promise<void> => page.locator('[data-save]').click();
export const view = (page: Page, name: 'visual' | 'json'): Promise<void> =>
  page.locator(`[data-view=${name}]`).click();

export async function open(page: Page): Promise<void> {
  await page.goto(EDITOR);
  await expect(version(page)).toHaveText('v3');
}

export async function definition<T>(page: Page): Promise<T> {
  await view(page, 'json');
  return JSON.parse(await page.locator('wf-editor #json').inputValue()) as T;
}
