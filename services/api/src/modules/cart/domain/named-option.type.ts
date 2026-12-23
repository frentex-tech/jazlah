import type { LocalizedText } from '@common/i18n/localized-text.type';

/** A named option of a line: a cutting style, a "without" item or a cook option's dish. */
export type NamedOption = Readonly<{ id: string; name: LocalizedText }>;
