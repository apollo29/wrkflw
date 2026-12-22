/**
 * Baut `@apollo29/workflow-elements` nach `dist/workflow-elements`: ESM-Bundles samt Lit,
 * DOMPurify und TipTap, dazu Typen und Prüfsummen (ADR 19). `npm ci` ruft es auf, denn der
 * Angular-Client braucht das Ergebnis; nach Änderungen an den Elementen `npm run build:elements`.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = dirname(fileURLToPath(import.meta.url));
const out = join(root, '../../dist/workflow-elements');

rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const { metafile } = await build({
  // Jeder Einstieg ist eine Datei für sich; gemeinsame Teile wären sonst eine dritte.
  entryPoints: {
    'wf-elements': join(root, 'src/index.ts'),
    'wf-templates': join(root, 'src/templates/index.ts'),
    'wf-editor': join(root, 'src/editor/index.ts'),
    'wf-admin': join(root, 'src/admin/index.ts'),
  },
  outdir: out,
  bundle: true,
  format: 'esm',
  target: 'es2022',
  minify: true,
  sourcemap: true,
  metafile: true,
  // Lizenzhinweise von Lit und DOMPurify bleiben im Bundle.
  legalComments: 'eof',
  tsconfig: join(root, 'tsconfig.json'),
  plugins: [
    {
      // Der Editor lädt den HTML-Editor bei Bedarf aus der Datei daneben, statt ihn mitzubringen.
      name: 'html-editor',
      setup: ({ onResolve }) =>
        onResolve({ filter: /^\.\.\/templates$/ }, () => ({
          path: './wf-templates.js',
          external: true,
        })),
    },
  ],
});

execFileSync(
  process.execPath,
  [join(root, '../../node_modules/typescript/bin/tsc'), '-p', join(root, 'tsconfig.build.json')],
  { stdio: 'inherit' },
);

// Typen neben jeder Datei, für Werkzeuge, die `exports` nicht lesen (auch `paths` hier im Repo).
for (const [file, source] of [
  ['wf-elements', 'index'],
  ['wf-templates', 'templates/index'],
  ['wf-editor', 'editor/index'],
  ['wf-admin', 'admin/index'],
]) {
  writeFileSync(
    join(out, `${file}.d.ts`),
    `export * from './types/workflow-elements/src/${source}';\n`,
  );
}

// Was die Typen von anderen Paketen brauchen, muss der Host mitbekommen (`skipLibCheck: false`).
const { dependencies } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
const checked = new Set();
function checkTypes(file) {
  if (checked.has(file)) return;
  checked.add(file);
  const code = readFileSync(file, 'utf8');
  for (const [, name] of code.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) {
    if (name.startsWith('.')) {
      const path = join(dirname(file), name);
      checkTypes(existsSync(`${path}.d.ts`) ? `${path}.d.ts` : join(path, 'index.d.ts'));
    } else if (!(name in dependencies)) {
      throw new Error(`${file} braucht «${name}», das nicht unter dependencies steht.`);
    }
  }
}
for (const file of ['wf-elements', 'wf-templates', 'wf-editor', 'wf-admin']) {
  checkTypes(join(out, `${file}.d.ts`));
}

for (const file of ['package.json', 'README.md']) {
  cpSync(join(root, file), join(out, file));
}
// TipTap und ProseMirror tragen keinen Lizenzhinweis im Code; die MIT-Lizenz verlangt ihn.
const nodeModules = join(root, '../../node_modules');
const packages = new Set(
  Object.keys(metafile.inputs)
    .map((file) => /.*node_modules\/((?:@[^/]+\/)?[^/]+)\//.exec(file)?.[1])
    .filter((name) => name !== undefined),
);
const licenses = [...packages].sort().map((name) => {
  const dir = join(nodeModules, name);
  const { version, license } = JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8'));
  const file = readdirSync(dir).find((f) => /^licen[cs]e(\.\w+)?$/i.test(f));
  if (!file) {
    throw new Error(`${name} hat keine Lizenzdatei.`);
  }
  return `${name} ${version} (${license})\n\n${readFileSync(join(dir, file), 'utf8').trim()}\n`;
});
writeFileSync(join(out, 'THIRD-PARTY-LICENSES.txt'), licenses.join(`\n${'-'.repeat(80)}\n\n`));

for (const file of ['wf-elements.js', 'wf-templates.js', 'wf-editor.js', 'wf-admin.js']) {
  const hash = createHash('sha256')
    .update(readFileSync(join(out, file)))
    .digest('hex');
  writeFileSync(join(out, `${file}.sha256`), `${hash}  ${file}\n`);
}
