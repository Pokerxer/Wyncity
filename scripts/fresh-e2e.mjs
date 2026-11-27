import { rmSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
for (const path of ['.next-e2e', '.next-live-e2e']) rmSync(path, { recursive: true, force: true });
const result = spawnSync(process.execPath, ['node_modules/@playwright/test/cli.js', 'test', ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(result.status ?? 1);
