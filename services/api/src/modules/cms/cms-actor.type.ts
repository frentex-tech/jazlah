/** Who changes the content, for its audit entry. */
export type CmsActor = Readonly<{ userId: string; ip: string | null }>;
