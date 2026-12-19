/** Fields of an audited entity before or after an action, as text (null when empty). Never secrets or unmasked personal data. */
export type AuditSnapshot = Readonly<Record<string, string | null>>;
