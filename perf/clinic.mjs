// Profiles the built API with Clinic.js while autocannon loads the hot read endpoints.
// Usage: node clinic.mjs doctor | flame | bubbleprof   (run one at a time; needs `pnpm build`
// in services/api, the local infra up, and port 3000 free: Clinic starts the API itself).
// The HTML report lands in results/<date>/clinic-<tool>.html.
//
// It calls the Clinic tools as libraries: the `clinic` command of 13.0.0 exits without
// profiling on Node 24.
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const here = (path) => fileURLToPath(new URL(path, import.meta.url));
const tool = process.argv[2];
if (!['doctor', 'flame', 'bubbleprof'].includes(tool)) {
  console.error('Usage: node clinic.mjs doctor | flame | bubbleprof');
  process.exit(1);
}
const date = new Date().toISOString().slice(0, 10);
const out = here(`results/${date}`);
mkdirSync(out, { recursive: true });

// bubbleprof records every async operation: lighter load, or the profile is too big to open.
const load =
  tool === 'bubbleprof'
    ? { CONNECTIONS: '10', DURATION: '5' }
    : { CONNECTIONS: '100', DURATION: '15' };
const endpoints =
  tool === 'bubbleprof'
    ? ['products', 'product']
    : ['products', 'product', 'categories', 'stories', 'coverage'];

process.chdir(here('../services/api'));
process.env.LOG_LEVEL = 'warn';
const Tool = createRequire(import.meta.url)(`@clinic/${tool}`);
const clinic = new Tool({ detectPort: true, dest: `${out}/clinic-data` });
// Clinic starts the API, calls this once the port answers, and stops the API after `done`.
clinic.on('port', (port, api, done) => {
  spawn('node', [here('autocannon/run.mjs'), ...endpoints], {
    env: { ...process.env, ...load, BASE_URL: `http://localhost:${port}` },
    stdio: 'inherit',
  }).on('exit', () => {
    done();
    // bubbleprof's `done` only closes its pipe: the API stops on SIGINT, as the CLI sends it.
    api.kill('SIGINT');
  });
});
clinic.collect(['node', 'dist/main'], (error, data) => {
  if (error) throw error;
  const html = `${out}/clinic-${tool}.html`;
  clinic.visualize(data, html, (failure) => {
    if (failure) throw failure;
    console.log(`Report: ${html}`);
  });
});
