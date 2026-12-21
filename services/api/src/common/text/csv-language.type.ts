import type { CSV_LANGUAGES } from './csv-languages.constants';

/** A CSV export's language (CSV_LANGUAGES). */
export type CsvLanguage = (typeof CSV_LANGUAGES)[number];
