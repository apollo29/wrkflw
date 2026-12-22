import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

export default function buildElements(): void {
  execFileSync(
    process.execPath,
    [join(__dirname, '../projects/workflow-elements/build.mjs'), '--ohne-typen'],
    { stdio: 'inherit' },
  );
}
