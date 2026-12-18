import { ApiProperty } from '@nestjs/swagger';
import { DashboardTopProductResponseDto } from './dashboard-top-product-response.dto';

/** The platform’s KPIs over a range of Riyadh days, net of refunds. */
export class AdminDashboardKpisResponseDto {
  @ApiProperty({
    format: 'date',
    example: '2026-12-01',
    description: 'The first day.',
  })
  from!: string;

  @ApiProperty({
    format: 'date',
    example: '2026-12-31',
    description: 'The last day, included.',
  })
  to!: string;

  @ApiProperty({
    type: 'integer',
    example: 320,
    description:
      'Orders placed (paid or cash on delivery), cancelled ones excluded.',
  })
  ordersCount!: number;

  @ApiProperty({
    type: 'integer',
    example: 8_000_000,
    description: 'Their totals, in halalas.',
  })
  grossSalesHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 150_000,
    description: 'Refunded in the range, in halalas.',
  })
  refundsHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 7_850_000,
    description: 'Gross minus refunds, in halalas.',
  })
  netSalesHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 24_531,
    description:
      'Net sales per order, in halalas, rounded down; 0 with no orders.',
  })
  averageOrderValueHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 58,
    description: 'Customers who signed up in the range.',
  })
  newCustomers!: number;

  @ApiProperty({
    type: 'integer',
    example: 96,
    description: 'Orders paid cash on delivery (share = this / ordersCount).',
  })
  codOrdersCount!: number;

  @ApiProperty({
    type: 'integer',
    example: 2_100_000,
    description: 'Their totals, in halalas.',
  })
  codSalesHalalas!: number;

  @ApiProperty({
    type: [DashboardTopProductResponseDto],
    description: 'The 10 best-selling products by net sales.',
  })
  topProducts!: DashboardTopProductResponseDto[];
}
