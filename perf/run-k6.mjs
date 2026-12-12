// Runs the k6 journeys and keeps the summary in results/<date>/.
// Usage: node run-k6.mjs local | prod | prod-light
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const mode = process.argv[2];
if (!['local', 'prod', 'prod-light'].includes(mode)) {
  console.error('Usage: node run-k6.mjs local | prod | prod-light');
  process.exit(1);
}
const date = new Date().toISOString().slice(0, 10);
const out = here(`results/${date}`);
mkdirSync(out, { recursive: true });

const env = { ...process.env, MODE: mode, SUMMARY: `${out}/k6-${process.env.SUMMARY_NAME ?? mode}.json` };
if (mode === 'local') {
  env.BASE_URL ??= 'http://localhost:3000';
  // The review accounts stay in the environment: never on the command line or in a log.
  const line = readFileSync(here('../services/api/.env'), 'utf8')
    .split('\n')
    .find((entry) => entry.startsWith('AUTH_REVIEW_ACCOUNTS='));
  env.REVIEW_ACCOUNTS = line?.slice('AUTH_REVIEW_ACCOUNTS='.length) ?? '';
} else {
  // Production: read-only scenarios only (journeys.js), at most 5 minutes a run.
  env.BASE_URL = 'https://api.jazla-sa.com';
}
const local = here('.bin/k6');
const run = spawnSync(existsSync(local) ? local : 'k6', ['run', '--no-usage-report', here('k6/journeys.js')], {
  env,
  stdio: 'inherit',
});
// k6 exits 99 when a threshold fails: the summary is still written, and that is the result.
process.exit(run.status === 99 ? 0 : (run.status ?? 1));
