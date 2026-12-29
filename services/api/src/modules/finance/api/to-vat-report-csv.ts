import type { CsvLanguage } from '@common/text/csv-language.type';
import { sarText, toCsv } from '@common/text/to-csv';
import type { VatReportResponseDto } from './dto/vat-report-response.dto';
import type { VatReportRowResponseDto } from './dto/vat-report-row-response.dto';
import { FINANCE_CSV_LABELS } from './finance-csv-labels';

/**
 * The output VAT report as CSV: a row per Riyadh day, then the total row, each with the
 * visit earnings' part (#1055), the refunds made and their VAT and the net VAT (QA M-8); `lang` words (QA U-16), SAR amounts.
 */
export function toVatReportCsv(
  report: VatReportResponseDto,
  lang: CsvLanguage = 'ar',
): string {
  const toRow = (row: Omit<VatReportRowResponseDto, 'date'>, day: string) => [
    day,
    String(row.orders),
    String(row.visitEarnings),
    ...[
      row.totalHalalas,
      row.vatHalalas,
      row.visitTotalHalalas,
      row.visitVatHalalas,
      row.refundedHalalas,
      row.refundedVatHalalas,
      row.netVatHalalas,
    ].map(sarText),
  ];
  const labels = FINANCE_CSV_LABELS[lang];
  return toCsv(labels.vatHeader, [
    ...report.rows.map((row) => toRow(row, row.date)),
    toRow(report, labels.total),
  ]);
}
