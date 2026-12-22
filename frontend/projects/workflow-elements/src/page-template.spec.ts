import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { render } from 'lit';
import { ALLOWED_ATTR, ALLOWED_TAGS, pageTemplate, sanitizePage } from './page-template';

const SRC = import.meta.dirname;

function sources(): [string, string][] {
  return readdirSync(SRC, { recursive: true, encoding: 'utf8' })
    .filter((f) => f.endsWith('.ts') && !f.endsWith('.spec.ts'))
    .map((f) => [f, readFileSync(join(SRC, f), 'utf8')]);
}

describe('Seitenvorlage', () => {
  it('escapt Werte und entfernt, was ausführt oder die Bedienung nachahmt', () => {
    const box = document.createElement('div');
    render(
      pageTemplate(
        '<h3>Hallo {{name}}</h3><script>x()</script><img src="x" onerror="x()"><a href="javascript:x()">a</a>' +
          '<form action="/weg"><input name="pw"><button>Weiter</button></form><p style="position:fixed" class="card" id="title">b</p>' +
          '<iframe src="/x"></iframe><svg><script>x()</script></svg>',
        { name: '<img src=x onerror=x()>' },
      ),
      box,
    );
    expect(box.querySelector('h3')?.textContent).toBe('Hallo <img src=x onerror=x()>');
    expect(box.querySelector('script,form,input,button,iframe,svg')).toBeNull();
    expect(box.querySelectorAll('[onerror],[style],[class],[id]').length).toBe(0);
    expect(box.querySelector('a')?.hasAttribute('href')).toBe(false);
  });

  it('entschärft einen Wert auch in einem Attribut', () => {
    const box = document.createElement('div');
    render(pageTemplate('<a href="{{ziel}}">x</a>', { ziel: 'javascript:x()' }), box);
    expect(box.querySelector('a')?.hasAttribute('href')).toBe(false);
  });

  it('behält Text, Tabellen, Bilder und Links', () => {
    const markup =
      '<table><tbody><tr><td colspan="2"><strong>a</strong></td></tr></tbody></table><img src="https://x.test/a.png" alt="b"><a href="/c" rel="noopener">c</a>';
    expect(sanitizePage(markup)).toBe(markup);
  });

  it('behält Gliederung und Ausrichtung, wie sie Angular bisher zeigte', () => {
    for (const markup of [
      '<section><dl><dt>T</dt><dd>D</dd></dl></section>',
      '<details open=""><summary>Mehr</summary><mark>a</mark> <del>b</del></details>',
      '<table align="center" bgcolor="#eeeeee"><tbody><tr><td valign="top">a</td></tr></tbody></table>',
    ]) {
      expect(sanitizePage(markup)).toBe(markup);
    }
  });

  it('setzt an Links immer rel="noopener"', () => {
    for (const rel of ['', ' rel="opener"', ' rel="noopener external"']) {
      expect(sanitizePage(`<a href="/c" target="_blank"${rel}>c</a>`)).toBe(
        '<a href="/c" target="_blank" rel="noopener">c</a>',
      );
    }
  });

  it('erlaubt dasselbe wie die Vorgabe für Formulare ohne JavaScript', () => {
    const php = readFileSync(
      join(SRC, '../../../../backend/src/Form/HtmlSanitizerInterface.php'),
      'utf8',
    );
    const list = (name: string): string[] =>
      [...(new RegExp(`${name} = \\[([^\\]]+)`).exec(php)?.[1] ?? '').matchAll(/'(\w+)'/g)].map(
        ([, value]) => value,
      );
    expect(list('ALLOWED_ELEMENTS')).toEqual(ALLOWED_TAGS);
    expect(list('ALLOWED_ATTRIBUTES')).toEqual(ALLOWED_ATTR);
  });

  it('ist die einzige Stelle, die HTML einsetzt (ADR 19)', () => {
    const files = sources();
    expect(files.length).toBeGreaterThan(5);
    const raw =
      /unsafeHTML|unsafeSVG|unsafeStatic|innerHTML|outerHTML|insertAdjacentHTML|document\.write/;
    expect(files.filter(([, code]) => raw.test(code)).map(([f]) => f)).toEqual([
      'page-template.ts',
    ]);
  });
});

describe('Regeln der Oberfläche', () => {
  it('nutzt keine festen Farben und keine eigene Schrift', () => {
    const styles = sources().filter(([f]) => f.endsWith('styles.ts'));
    expect(styles.length).toBe(6);
    expect(styles.map(([, code]) => code).join()).toContain('--wfb-primary');
    expect(styles.map(([, code]) => code).join()).not.toMatch(
      /#[0-9a-f]{3,8}\b|rgba?\(|hsla?\(|font-family(?!: var\(--wfb-font-mono, inherit\))/i,
    );
  });

  it('hat keine festen Texte im Template', () => {
    const fixed = (code: string): string[] =>
      [...code.matchAll(/>\s*([A-Za-zÄÖÜäöüß]{2,}[^<>{}$`();=]*)(?=<\/|\$\{)/g)].map((m) => m[1]);
    expect(fixed('html`<p>Hallo ${name}</p>`')).toEqual(['Hallo ']);
    expect(sources().flatMap(([, code]) => fixed(code))).toEqual([]);
  });
});
