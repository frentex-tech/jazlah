import type { CharityProofFile } from '../charity-proof-file.type';
import type { CharityProofFiles } from '../ports/charity-proof-files.port';

/** Uploaded proof files in memory (unit tests only). */
export class FixedCharityProofFiles implements CharityProofFiles {
  constructor(private readonly files: readonly CharityProofFile[] = []) {}

  find(ids: readonly string[]): Promise<CharityProofFile[]> {
    return Promise.resolve(this.files.filter((file) => ids.includes(file.id)));
  }
}
