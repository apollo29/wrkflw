/**
 * Legt die Bundles für das Composer-Paket nach `laravel/resources/dist` (ADR 20): Ein Laravel-Host
 * hat kein Node, und Composer liefert nur, was im Repository steht. Aufruf über
 * `npm run build:laravel`; mit `--pruefen` ändert es nichts und scheitert, wenn etwas veraltet ist.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = dirname(fileURLToPath(import.meta.url));
const dist = join(root, '../../dist/workflow-elements');
const out = join(root, '../../../laravel/resources/dist');

const version = (code) => createHash('sha256').update(code).digest('hex').slice(0, 12);
/** Ohne den Verweis auf die Source-Map; sie wäre viermal so gross und liegt nur im Release. */
const bundle = (name) =>
  readFileSync(join(dist, name), 'utf8').replace(/\n\/\/# sourceMappingURL=\S+\s*$/, '\n');

const files = {};
for (const name of ['wf-elements.js', 'wf-templates.js', 'wf-admin.js']) {
  files[name] = bundle(name);
}
// Die Fassung in der Adresse: So mischt kein Zwischenspeicher alte und neue Dateien.
const url = (name) => `./${name}?v=${version(files[name])}`;
files['wf-editor.js'] = bundle('wf-editor.js').replaceAll(
  './wf-templates.js',
  url('wf-templates.js'),
);
if (!files['wf-editor.js'].includes(url('wf-templates.js'))) {
  throw new Error('wf-editor.js lädt wf-templates.js nicht mehr; laravel.mjs anpassen.');
}

const sources = {
  '../index': 'wf-elements.js',
  '../templates': 'wf-templates.js',
  '../editor': 'wf-editor.js',
  '../admin': 'wf-admin.js',
};
const { outputFiles } = await build({
  entryPoints: [join(root, 'src/laravel/index.ts')],
  bundle: true,
  write: false,
  format: 'esm',
  target: 'es2022',
  tsconfig: join(root, 'tsconfig.json'),
  plugins: [
    {
      name: 'bundles',
      setup: ({ onResolve }) =>
        onResolve({ filter: /^\.\.\/(index|templates|editor|admin)$/ }, ({ path }) => ({
          path: url(sources[path]),
          external: true,
        })),
    },
  ],
});
files['wf-laravel.js'] = outputFiles[0].text;
files['THIRD-PARTY-LICENSES.txt'] = readFileSync(join(dist, 'THIRD-PARTY-LICENSES.txt'), 'utf8');
files['manifest.json'] =
  `${JSON.stringify({ 'wf-laravel.js': version(files['wf-laravel.js']) })}\n`;

const present = existsSync(out) ? readdirSync(out) : [];
const stale = [
  ...Object.keys(files).filter(
    (name) => !present.includes(name) || readFileSync(join(out, name), 'utf8') !== files[name],
  ),
  ...present.filter((name) => !(name in files)),
];
if (process.argv.includes('--pruefen')) {
  if (stale.length > 0) {
    console.error(
      `laravel/resources/dist ist veraltet (${stale.join(', ')}). In frontend/ «npm run build:laravel» ausführen und mit einchecken.`,
    );
    process.exit(1);
  }
} else {
  mkdirSync(out, { recursive: true });
  for (const name of present.filter((file) => !(file in files))) {
    rmSync(join(out, name));
  }
  for (const [name, code] of Object.entries(files)) {
    writeFileSync(join(out, name), code);
  }
}
