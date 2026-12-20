import { toCsv } from '@common/text/to-csv';
import type { VatReportResponseDto } from './dto/vat-report-response.dto';

const HEADER = ['date', 'orders', 'totalHalalas', 'vatHalalas'];

/** The output VAT report as CSV: a row per Riyadh day, then a `total` row. */
export function toVatReportCsv(report: VatReportResponseDto): string {
  return toCsv(HEADER, [
    ...report.rows.map((row) => [
      row.date,
      String(row.orders),
      String(row.totalHalalas),
      String(row.vatHalalas),
    ]),
    [
      'total',
      String(report.orders),
      String(report.totalHalalas),
      String(report.vatHalalas),
    ],
  ]);
}
