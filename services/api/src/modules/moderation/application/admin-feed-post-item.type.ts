/** A listing or buy request in an admin list, with its open reports (contract §5.3). */
export type AdminFeedPostItem<P> = Readonly<{ post: P; openReports: number }>;
