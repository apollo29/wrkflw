import { expect, Page, Request, Route } from '@playwright/test';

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
  // Das Element kann von sich aus gerade neu laden; eine Anfrage löst dann die andere ab.
  const pending = new Set<Request>();
  const hold = (route: Route): void => void pending.add(route.request());
  const failed = (request: Request): void => void pending.delete(request);
  page.on('requestfailed', failed);
  await page.route(url, hold);
  const started = page.waitForRequest(url);
  await load();
  await started;
  await expect.poll(() => pending.size).toBe(1);
  await page.unroute(url, hold); // Was das neue Element lädt, kommt an.
  await turboRestore(page);
  await expect.poll(() => pending.size).toBe(0);
  page.off('requestfailed', failed);
}
