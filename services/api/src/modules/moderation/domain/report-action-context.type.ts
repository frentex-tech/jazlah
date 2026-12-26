import type { ReportStatus } from './report-status.type';

/**
 * What decides a report's actions beyond its status (contract §3.2): a warning already
 * given on it, the reported user banned now, and the post it is about (the target, or a
 * conversation's `context`) neither `removed` nor `deleted`.
 */
export type ReportActionContext = Readonly<{
  status: ReportStatus;
  hasWarned: boolean;
  reportedUserBanned: boolean;
  contextRemovable: boolean;
}>;
