import type { CsvLanguage } from '@common/text/csv-language.type';
import { sarText, toCsv } from '@common/text/to-csv';
import type { SalesReportResponseDto } from './dto/sales-report-response.dto';
import type { SalesReportRowResponseDto } from './dto/sales-report-row-response.dto';
import { FINANCE_CSV_LABELS } from './finance-csv-labels';

/** The sales report as CSV: a row per day or store, then the total row; `lang` words (QA U-16), SAR amounts. */
export function toSalesReportCsv(
  report: SalesReportResponseDto,
  lang: CsvLanguage = 'ar',
): string {
  const labels = FINANCE_CSV_LABELS[lang];
  const toRow = (row: SalesReportRowResponseDto, key: string) => [
    key,
    row.vendorName?.[lang] ?? '',
    String(row.orders),
    sarText(row.salesHalalas),
    sarText(row.commissionHalalas),
  ];
  return toCsv(labels.salesHeader, [
    ...report.rows.map((row) => toRow(row, row.key)),
    toRow(report.total, labels.total),
  ]);
}
