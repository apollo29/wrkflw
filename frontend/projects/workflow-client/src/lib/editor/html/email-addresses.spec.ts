import EXAMPLES from '../../../../../../../docs/schema/email-addresses.examples.json';
import { checkAddresses } from './email-addresses';

describe('checkAddresses', () => {
  // Dieselben Fälle prüft die Engine beim Versand (`EmailAddressesTest`).
  it.each(EXAMPLES)('$name', ({ html, expected }) => {
    expect(checkAddresses(html)).toBe(expected);
    expect(checkAddresses(expected)).toBe(expected);
  });
});
