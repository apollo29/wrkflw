# Frontend (Angular-Workspace)

- `projects/workflow-client` — Library `@apollo29/workflow-client`
- `projects/workflow-elements` — Web Components `@apollo29/workflow-elements` (ohne Angular)
- `projects/demo` — Demo-App, bindet die Library über `tsconfig`-Pfade direkt aus dem Quellcode ein
- `tools/public-api.mjs` — hält die öffentliche API des Clients fest (`public-api.txt`)
- `e2e/` — Playwright-Abnahme

```bash
npm ci                         # baut auch die Web Components nach dist/
npm run build:elements         # nach Änderungen an ihnen; Client und Demo lesen dist/
npm test                       # Vitest (Library, Demo, Web Components)
npx ng build workflow-client
npm run api:check              # vergleicht die öffentliche API; gewollte Änderung: api:update
npx ng build demo
npx ng serve demo              # http://localhost:4200
npx playwright test            # startet die Demo selbst; lokales Chromium per PW_CHROMIUM_PATH
```
