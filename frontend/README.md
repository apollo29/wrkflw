# Frontend (Angular-Workspace)

- `projects/workflow-client` — Library `@apollo29/workflow-client`
- `projects/workflow-elements` — Web Components `@apollo29/workflow-elements` (ohne Angular)
- `projects/demo` — Demo-App, bindet die Library über `tsconfig`-Pfade direkt aus dem Quellcode ein
- `e2e/` — Playwright-Abnahme

```bash
npm ci
npm test                       # Vitest (Library, Demo, Web Components)
npx ng build workflow-client
npm run build:elements
npx ng build demo
npx ng serve demo              # http://localhost:4200
npx playwright test            # startet die Demo selbst; lokales Chromium per PW_CHROMIUM_PATH
```
