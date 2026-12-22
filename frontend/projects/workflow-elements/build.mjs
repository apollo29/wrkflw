/**
 * Baut `@apollo29/workflow-elements` nach `dist/workflow-elements`: ein ESM-Bundle samt Lit
 * und DOMPurify, dazu Typen und Prüfsumme (ADR 19). `--ohne-typen` baut nur das Bundle
 * (für die End-to-End-Tests).
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = dirname(fileURLToPath(import.meta.url));
const out = join(root, '../../dist/workflow-elements');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

await build({
  entryPoints: { 'wf-elements': join(root, 'src/index.ts') },
  outdir: out,
  bundle: true,
  format: 'esm',
  target: 'es2022',
  minify: true,
  sourcemap: true,
  // Lizenzhinweise von Lit und DOMPurify bleiben im Bundle.
  legalComments: 'eof',
  tsconfig: join(root, 'tsconfig.json'),
});

if (!process.argv.includes('--ohne-typen')) {
  execFileSync(
    process.execPath,
    [join(root, '../../node_modules/typescript/bin/tsc'), '-p', join(root, 'tsconfig.build.json')],
    { stdio: 'inherit' },
  );
}

for (const file of ['package.json', 'README.md']) {
  cpSync(join(root, file), join(out, file));
}
const hash = createHash('sha256')
  .update(readFileSync(join(out, 'wf-elements.js')))
  .digest('hex');
writeFileSync(join(out, 'wf-elements.js.sha256'), `${hash}  wf-elements.js\n`);
