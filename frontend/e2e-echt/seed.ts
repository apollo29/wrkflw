import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import buildElements from '../e2e/build-elements';
import { MAIL_LOG } from '../playwright.echt.config';

/** Frischer Seed 9.13 vor jedem Lauf (leert auch das Mail-Log), dazu die Bundles der Elemente. */
export default function seed(): void {
  buildElements();
  execFileSync('php', [join(__dirname, '../../backend/demo/seed.php')], {
    stdio: 'inherit',
    env: { ...process.env, WF_DEMO_MAIL_LOG: MAIL_LOG },
  });
}
