import { expect, Page } from '@playwright/test';

/** Turbo legt eine Kopie des <body> ab und setzt sie bei «Zurück» wieder ein. */
export async function turboRestore(page: Page): Promise<void> {
  await page.evaluate(() => {
    const cached = document.body.cloneNode(true);
    document.body.replaceWith(document.createElement('body'));
    document.body.replaceWith(cached);
  });
}

/**
 * Wie {@link turboRestore}, während das Element noch lädt: `load` löst eine Anfrage an `url` aus, die
 * offen bleibt. Räumt das alte Element auf, bricht es sie ab.
 */
export async function expectAbortOnTurbo(
  page: Page,
  url: string | RegExp,
  load: () => Promise<unknown>,
): Promise<void> {
  await page.route(url, () => undefined, { times: 1 });
  const started = page.waitForRequest(url);
  await load();
  const request = await started;
  const aborted = page.waitForEvent('requestfailed', {
    predicate: (r) => r === request,
    timeout: 5000,
  });
  await turboRestore(page);
  expect((await aborted).failure()?.errorText).toContain('ERR_ABORTED');
}
