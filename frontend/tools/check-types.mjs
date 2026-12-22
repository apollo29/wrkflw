/**
 * Prüft die gebauten Typen beider Pakete wie ein Host mit `skipLibCheck: false` (#45). Dass die
 * Elemente kein Paket brauchen, das sie nicht mitbringen, prüft ihr Build.
 */
import { readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const dist = join(dirname(fileURLToPath(import.meta.url)), '../dist');
const elements = join(dist, 'workflow-elements');
const client = join(dist, 'workflow-client/types');
const files = [elements, client].flatMap((dir) =>
  readdirSync(dir)
    .filter((f) => f.endsWith('.d.ts'))
    .map((f) => join(dir, f)),
);
const program = ts.createProgram(files, {
  strict: true,
  noEmit: true,
  skipLibCheck: false,
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.Preserve,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  lib: ['lib.es2023.d.ts', 'lib.dom.d.ts', 'lib.dom.iterable.d.ts'],
  types: [],
  paths: {
    '@apollo29/workflow-elements': [join(elements, 'wf-elements')],
    '@apollo29/workflow-elements/templates': [join(elements, 'wf-templates')],
    '@apollo29/workflow-elements/editor': [join(elements, 'wf-editor')],
    '@apollo29/workflow-elements/admin': [join(elements, 'wf-admin')],
  },
});
const problems = ts.getPreEmitDiagnostics(program);
if (problems.length > 0) {
  console.error(
    ts.formatDiagnostics(problems, {
      getCanonicalFileName: (f) => f,
      getCurrentDirectory: () => process.cwd(),
      getNewLine: () => '\n',
    }),
  );
  process.exit(1);
}
console.log(`Typen vollständig, auch mit skipLibCheck: false (${files.length} Einstiege).`);
