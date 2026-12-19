import type { VatReport } from '../application/vat-report.type';
import type { VatReportResponseDto } from './dto/vat-report-response.dto';

/** The VAT report as the API sends it. */
export function toVatReportResponse(report: VatReport): VatReportResponseDto {
  return {
    rows: report.rows.map((row) => ({
      date: row.date,
      orders: row.orders,
      totalHalalas: row.total.halalas,
      vatHalalas: row.vat.halalas,
    })),
    orders: report.orders,
    totalHalalas: report.total.halalas,
    vatHalalas: report.vat.halalas,
  };
}
