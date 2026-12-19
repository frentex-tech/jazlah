import { toCsv } from '@common/text/to-csv';
import type { SalesReportResponseDto } from './dto/sales-report-response.dto';
import type { SalesReportRowResponseDto } from './dto/sales-report-row-response.dto';

const HEADER = ['key', 'vendor', 'orders', 'salesHalalas', 'commissionHalalas'];

/** The sales report as CSV: a row per day or store, then the `total` row. */
export function toSalesReportCsv(report: SalesReportResponseDto): string {
  const toRow = (row: SalesReportRowResponseDto) => [
    row.key,
    row.vendorName?.ar ?? '',
    String(row.orders),
    String(row.salesHalalas),
    String(row.commissionHalalas),
  ];
  return toCsv(HEADER, [...report.rows.map(toRow), toRow(report.total)]);
}
