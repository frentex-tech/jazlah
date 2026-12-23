import type { ADHA_PHASES } from './adha-phases.constants';

/** `closed`, `early` or `direct`: Adha products are bought only in `early` or `direct`. */
export type AdhaPhase = (typeof ADHA_PHASES)[number];
