import type { Money } from '@common/money/money';
import type { OrderExportRow } from './order-export-row.type';

/** An order in the admin's CSV export: its row and what its succeeded refunds returned (QA M-13). */
export type ExportedOrder = OrderExportRow & Readonly<{ refunded: Money }>;
