import manifest from '../../package.json';
import { API_VERSION, CLIENT_VERSION, isCompatibleEngine } from './version';

describe('version', () => {
  it('bindet dieselbe Version der Web Components (ADR 19)', () => {
    expect(manifest.dependencies['@apollo29/workflow-elements']).toBe(manifest.version);
  });

  it('client major matches the API version', () => {
    expect(Number.parseInt(CLIENT_VERSION, 10)).toBe(API_VERSION);
  });

  it('accepts engines of the same major version only', () => {
    expect(isCompatibleEngine('3.0.0')).toBe(true);
    expect(isCompatibleEngine('3.4.1-dev')).toBe(true);
    expect(isCompatibleEngine('2.3.1')).toBe(false);
    expect(isCompatibleEngine('')).toBe(false);
  });
});
