import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * The bytes of the design photo `assets/<name>.jpg` (exported from the Figma design),
 * read beside this file so it works from source (`pnpm db:seed`) and from the built
 * image (`dist-seed/`, where the Dockerfile copies the folder).
 */
export function readSeedPhoto(name: string): Buffer {
  return readFileSync(join(__dirname, 'assets', `${name}.jpg`));
}
