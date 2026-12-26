import type { REPORT_ACTIONS } from './report-actions.constants';

export type ReportAction = (typeof REPORT_ACTIONS)[number];
