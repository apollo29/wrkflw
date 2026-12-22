/**
 * Dieselbe Prüfung wie beim Versand in der Engine (`EmailAddresses.php`), für den Quelltext-Modus:
 * Nicht erlaubte Adressen werden zu `#`, alles andere bleibt Zeichen für Zeichen. Gesucht wird jede
 * Stelle, die ein Adress-Attribut sein könnte, ohne Rücksicht auf ihr Umfeld.
 */
const ATTRIBUTE =
  /(?<=[\t\n\f\r /"'])((?:xlink:)?href|action|formaction|src)[\t\n\f\r ]*=[\t\n\f\r ]*(?:"([^"]*)"|'([^']*)'|([^\t\n\f\r >"'][^\t\n\f\r >]*))/dgi;

const LINK = /^(https?|ftps?|mailto|tel|callto|sms|cid|xmpp)$/i;
const SOURCE = /^(https?|cid)$/i;

function isSafe(value: string, source: boolean): boolean {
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
    (source && /^data:image\//i.test(address))
  );
}

export function checkAddresses(html: string): string {
  let result = html;
  const pattern = new RegExp(ATTRIBUTE);
  for (let m = pattern.exec(result); m !== null; m = pattern.exec(result)) {
    const [start, end] = (m.indices?.[2] ?? m.indices?.[3] ?? m.indices?.[4])!;
    if (!isSafe(result.slice(start, end), m[1]!.toLowerCase() === 'src')) {
      result = `${result.slice(0, start)}#${result.slice(end)}`;
    }
    // Im Wert weitersuchen: Er kann ein Attribut nur vortäuschen, und das echte beginnt darin.
    pattern.lastIndex = start;
  }
  return result;
}
