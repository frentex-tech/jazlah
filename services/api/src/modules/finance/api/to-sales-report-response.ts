import type { SalesReport } from '../application/sales-report.type';
import type { SalesReportResponseDto } from './dto/sales-report-response.dto';

/** The sales report as the API sends it. */
export function toSalesReportResponse(
  report: SalesReport,
): SalesReportResponseDto {
  return {
    rows: report.rows.map((row) => ({
      key: row.key,
      vendorName: row.vendorName,
      orders: row.orders,
      salesHalalas: row.sales.halalas,
      commissionHalalas: row.commission.halalas,
    })),
    total: {
      key: 'total',
      vendorName: null,
      orders: report.total.orders,
      salesHalalas: report.total.sales.halalas,
      commissionHalalas: report.total.commission.halalas,
    },
  };
}
