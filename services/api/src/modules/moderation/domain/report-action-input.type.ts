import type { ReportAction } from './report-action.type';

/** The body of `POST /v1/admin/feed/reports/:id/actions` (contract §5.4). */
export type ReportActionInput = Readonly<{
  action: ReportAction;
  reasonCode: string | null;
  note: string | null;
}>;
