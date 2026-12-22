/**
 * Dieselbe Prüfung wie beim Versand in der Engine (`EmailAddresses.php`, dort die Begründung), für den
 * Quelltext-Modus: Nicht erlaubte Adressen werden zu `#`, alles andere bleibt Zeichen für Zeichen.
 */
/** Ein Attribut: Name, Wert in `"`, in `'` oder ohne; Gruppe 5, wenn der Wert fehlt oder nicht endet. */
const ATTRIBUTE =
  /[\t\n\f\r /]*(=?[^\t\n\f\r />=]*)(?:[\t\n\f\r ]*=[\t\n\f\r ]*(?:"([^"]*)"|'([^']*)'|([^\t\n\f\r >"'][^\t\n\f\r >]*)|(["'>]|$)))?/dy;
const ADDRESSES = ['href', 'xlink:href', 'src', 'action', 'formaction'];

const LINK = /^(https?|ftps?|mailto|tel|callto|sms|cid|xmpp)$/i;
const SOURCE = /^(https?|cid)$/i;

function isSafe(value: string, source: boolean, image: boolean): boolean {
  const address = value
    .replace(/&#(?:x([0-9a-f]+)|([0-9]+));?/gi, (_, hex?: string, decimal?: string) => {
      const code = hex === undefined ? Number(decimal) : Number.parseInt(hex, 16);
      return code > 0 && code < 128 ? String.fromCharCode(code) : '!';
    })
    .replace(/&colon;/gi, ':')
    .replace(/&(?:Tab|NewLine);/gi, '')
    // Browser übergehen Leer- und Steuerzeichen im Schema.
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u0020]/g, '');
  const scheme = /^([^/?#{]*?):/.exec(address)?.[1];
  return (
    scheme === undefined ||
    (source ? SOURCE : LINK).test(scheme) ||
    (source && image && /^data:image\//i.test(address))
  );
}

export function checkAddresses(html: string): string {
  const found = new Map<number, number>();
  // Ab hier ist schon gelesen; hält verschachtelte Tags linear.
  const seen = new Set<string>();
  const tags = /<([a-z][^\t\n\f\r />]*)/gi;
  const attribute = new RegExp(ATTRIBUTE);
  for (let tag = tags.exec(html); tag !== null; tag = tags.exec(html)) {
    const image = tag[1]!.toLowerCase() === 'img';
    let at = tag.index + tag[0].length;
    tags.lastIndex = tag.index + 2;
    for (let key = `${at}${image}`; !seen.has(key); key = `${at}${image}`) {
      seen.add(key);
      attribute.lastIndex = at;
      const m = attribute.exec(html);
      const name = m?.[1]?.toLowerCase() ?? '';
      if (m === null || name === '' || m[5] !== undefined) {
        break;
      }
      at = attribute.lastIndex;
      const range = m.indices?.[2] ?? m.indices?.[3] ?? m.indices?.[4];
      if (range === undefined || !ADDRESSES.includes(name)) {
        continue;
      }
      const value = html.slice(...range);
      if (!isSafe(value, name === 'src', image)) {
        const start = range[0] + /^[\t\n\f\r ]*/.exec(value)![0].length;
        let run = /^[^\t\n\f\r "'<>=]*/.exec(html.slice(start, range[1]))![0];
        if (html[start + run.length] === '>') {
          // Ein Kommentar darf durch die Prüfung nicht offen bleiben.
          run = run.replace(/--!?$/, '');
        }
        found.set(start, start + run.length);
      }
    }
  }
  let result = '';
  let done = 0;
  for (const [start, end] of [...found].sort(([a], [b]) => a - b)) {
    result += `${html.slice(done, start)}#`;
    done = end;
  }
  return result + html.slice(done);
}
