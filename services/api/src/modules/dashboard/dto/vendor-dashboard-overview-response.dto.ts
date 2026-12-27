import { ApiProperty } from '@nestjs/swagger';
import { DashboardOverviewResponseDto } from './dashboard-overview-response.dto';
import { WaitingOrdersResponseDto } from './waiting-orders-response.dto';
import { StoreProductCountsResponseDto } from './store-product-counts-response.dto';

/** Store-only actions are independent of the chart range. */
export class VendorDashboardOverviewResponseDto extends DashboardOverviewResponseDto {
  @ApiProperty({
    type: WaitingOrdersResponseDto,
    description: 'New and confirmed orders across all delivery days.',
  })
  waitingOrders!: WaitingOrdersResponseDto;
  @ApiProperty({
    type: StoreProductCountsResponseDto,
    description: 'The store’s catalog across all statuses.',
  })
  products!: StoreProductCountsResponseDto;
}
