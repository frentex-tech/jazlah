/** The filter of `GET /v1/admin/feed/banned-users` (contract §5.5): `q` matches the name or the mobile number. */
export type BannedUserFilter = Readonly<{ q?: string }>;
