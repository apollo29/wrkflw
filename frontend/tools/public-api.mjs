/**
 * Hält die öffentliche API von `@apollo29/workflow-client` fest (#45): Exporte mit ihren
 * öffentlichen Angaben, Selektoren, Ein- und Ausgaben, dazu Routen und CSS-Variablen `--wfb-*`.
 * Quelle sind die gebauten Typen, darum zuerst `npx ng build workflow-client`.
 *
 *   npm run api:check    vergleicht mit projects/workflow-client/public-api.txt
 *   npm run api:update   schreibt die Datei neu; jede Änderung gehört in den Migrationsleitfaden
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist/workflow-client');
const reference = join(root, 'projects/workflow-client/public-api.txt');

const [typesFile] = readdirSync(join(dist, 'types')).filter((f) => f.endsWith('.d.ts'));
const source = ts.createSourceFile(
  typesFile,
  readFileSync(join(dist, 'types', typesFile), 'utf8'),
  ts.ScriptTarget.Latest,
  true,
);
const printer = ts.createPrinter({ removeComments: true });
/** Die Reihenfolge in Vereinigungen von Texten wechselt mit dem Build. */
const print = (node) =>
  printer
    .printNode(ts.EmitHint.Unspecified, node, source)
    .replace(/(["'])[^"'\n]*\1(?: \| \1[^"'\n]*\1)+/g, (u) => u.split(' | ').sort().join(' | '));

const hidden = new Set([ts.SyntaxKind.PrivateKeyword, ts.SyntaxKind.ProtectedKeyword]);
const isPublic = (member) =>
  !(member.modifiers ?? []).some((m) => hidden.has(m.kind)) &&
  !ts.isPrivateIdentifier(member.name ?? member);

/** `ɵcmp`/`ɵdir`/`ɵpipe`: Selektor, Eingaben, Ausgaben; der Rest ist Sache von Angular. */
function angular(member) {
  const args = member.type.typeArguments ?? [];
  const text = (i) => (args[i] ? print(args[i]).replace(/\s+/g, ' ') : 'never');
  return member.name.text === 'ɵpipe'
    ? `  @pipe ${text(1)}`
    : `  @selector ${text(1)}\n  @inputs ${text(3)}\n  @outputs ${text(4)}`;
}

function describeClass(node) {
  const heritage = (node.heritageClauses ?? []).map((h) => ' ' + print(h)).join('');
  const lines = [];
  for (const member of node.members) {
    const name = member.name && ts.isIdentifier(member.name) ? member.name.text : '';
    if (/^ɵ(cmp|dir|pipe)$/.test(name)) {
      lines.push(angular(member));
    } else if (!name.startsWith('ɵ') && isPublic(member)) {
      lines.push('  ' + print(member));
    }
  }
  return [`class ${node.name.text}${heritage}`, ...lines.sort()].join('\n');
}

/** Texte und die Versionsnummer dürfen sich ändern, ohne dass die API eine andere ist. */
function withoutTexts(text) {
  return /^const (MESSAGES_|CLIENT_VERSION)/.test(text)
    ? text.replace(/(:| =) "(?:[^"\\]|\\.)*";/g, '$1 string;')
    : text;
}

const declared = new Map();
const exported = new Map();
for (const statement of source.statements) {
  if (ts.isExportDeclaration(statement) && statement.exportClause) {
    for (const e of statement.exportClause.elements) {
      exported.set(e.name.text, (e.propertyName ?? e.name).text);
    }
    continue;
  }
  const names = ts.isVariableStatement(statement)
    ? statement.declarationList.declarations.map((d) => d.name.text)
    : [statement.name?.text];
  const text = ts.isClassDeclaration(statement)
    ? describeClass(statement)
    : withoutTexts(print(statement).replace(/^(export |declare )+/, ''));
  for (const name of names) {
    if (name) {
      declared.set(name, [...(declared.get(name) ?? []), text]);
      if (statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)) {
        exported.set(name, name);
      }
    }
  }
}

// Nicht exportierte Typen, die in der öffentlichen API vorkommen, gehören dazu.
const internal = new Set();
const visit = (text) => {
  for (const [word] of text.matchAll(/[A-Za-z_$][\w$]*/g)) {
    if (declared.has(word) && !exported.has(word) && !internal.has(word)) {
      internal.add(word);
      declared.get(word).forEach(visit);
    }
  }
};
for (const local of exported.values()) {
  (declared.get(local) ?? []).forEach(visit);
}

const tokens = new Set();
for (const file of readdirSync(join(dist, 'styles'))) {
  for (const [, token] of readFileSync(join(dist, 'styles', file), 'utf8').matchAll(
    /^\s*(--wfb-[\w-]+)\s*:/gm,
  )) {
    tokens.add(token);
  }
}

const routes = [
  ...readFileSync(join(root, 'projects/workflow-client/src/lib/shell/routes.ts'), 'utf8').matchAll(
    /^\s+(?:\{ )?path: '([^']*)'/gm,
  ),
].map(([, path]) => `/${path}`);

const sorted = (names) => [...names].sort((a, b) => (a < b ? -1 : 1));
const report =
  [
    '# Öffentliche API von @apollo29/workflow-client, erzeugt mit `npm run api:update`',
    '## Exporte',
    ...sorted(exported.keys()).map((n) => {
      const local = exported.get(n);
      return (
        (declared.get(local) ?? [`${local} (weitergereicht)`]).join('\n') +
        (local === n ? '' : `\n  @as ${n}`)
      );
    }),
    '## Nicht exportiert, aber darin genannt',
    ...sorted(internal).map((n) => declared.get(n).join('\n')),
    '## Routen unter workflowAdminRoutes',
    routes.join('\n'),
    '## CSS-Variablen',
    sorted(tokens).join('\n'),
  ].join('\n\n') + '\n';

if (process.argv.includes('--schreiben')) {
  writeFileSync(reference, report);
  console.log(`${exported.size} Exporte, ${tokens.size} CSS-Variablen festgehalten.`);
} else {
  const before = readFileSync(reference, 'utf8');
  if (before !== report) {
    // Je Eintrag verglichen: Dieselbe Zeile kommt an vielen Stellen vor.
    const entries = (text) =>
      new Map(text.split(/\n\n/).map((entry) => [entry.split('\n', 1)[0], entry.split('\n')]));
    const [old, now] = [entries(before), entries(report)];
    for (const title of new Set([...old.keys(), ...now.keys()])) {
      const [a, b] = [old.get(title) ?? [], now.get(title) ?? []];
      const removed = a.filter((line) => !b.includes(line)).map((line) => `- ${line}`);
      const added = b.filter((line) => !a.includes(line)).map((line) => `+ ${line}`);
      if (removed.length + added.length > 0) {
        console.error([`\n${title}`, ...removed, ...added].join('\n'));
      }
    }
    console.error(
      '\nDie öffentliche API hat sich geändert. Gewollt? Dann `npm run api:update` und im Migrationsleitfaden festhalten.',
    );
    process.exit(1);
  }
  console.log(
    `Öffentliche API unverändert (${exported.size} Exporte, ${tokens.size} CSS-Variablen).`,
  );
}
