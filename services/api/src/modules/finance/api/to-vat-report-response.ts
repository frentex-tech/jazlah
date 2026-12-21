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
      refundedHalalas: row.refunded.halalas,
      refundedVatHalalas: row.refundedVat.halalas,
      netVatHalalas: row.netVat.halalas,
    })),
    orders: report.orders,
    totalHalalas: report.total.halalas,
    vatHalalas: report.vat.halalas,
    refundedHalalas: report.refunded.halalas,
    refundedVatHalalas: report.refundedVat.halalas,
    netVatHalalas: report.netVat.halalas,
  };
}
