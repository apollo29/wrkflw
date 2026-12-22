import EXAMPLES from '../../../../../../../docs/schema/email-addresses.examples.json';
import { checkAddresses } from './email-addresses';

describe('checkAddresses', () => {
  // Dieselben Fälle prüft die Engine beim Versand (`EmailAddressesTest`).
  it.each(EXAMPLES)('$name', ({ html, expected }) => {
    expect(checkAddresses(html)).toBe(expected);
    expect(checkAddresses(expected)).toBe(expected);
  });

  it('ändert nur echte Adress-Attribute, auch bei Werten, die wie HTML aussehen', () => {
    const parts = [
      '&quot;',
      '&apos;',
      ' ',
      '=',
      '&gt;',
      '&lt;a ',
      '/',
      'href=',
      'src=a:b',
      ' onerror=x',
      'javascript:',
      '&#58;',
      '\n',
      'ä',
    ];
    let seed = 20261222;
    const random = (max: number) => (seed = (seed * 48271) % 2147483647) % max;
    const value = () =>
      Array.from({ length: 1 + random(12) }, () => parts[random(parts.length)]).join('');
    for (let n = 0; n < 2000; n++) {
      const [a, b, c, d] = [value(), value(), value(), value()];
      const mail = (address: string) =>
        `<p title='${a}'>${b}</p><img alt="${c}" src="https://a.example/${d}">` +
        `<a title="${d}" href="${address}" class='${a}'>${c}</a>`;
      expect(checkAddresses(mail(`https://a.example/${b}`))).toBe(mail(`https://a.example/${b}`));
      expect(checkAddresses(mail('javascript:x'))).toBe(mail('#'));
    }
  });
});
