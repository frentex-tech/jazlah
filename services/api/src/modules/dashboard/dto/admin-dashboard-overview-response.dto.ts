import { ApiProperty } from '@nestjs/swagger';
import { DashboardAttentionResponseDto } from './dashboard-attention-response.dto';
import { DashboardTopVendorResponseDto } from './dashboard-top-vendor-response.dto';
import { VendorDashboardOverviewResponseDto } from './vendor-dashboard-overview-response.dto';

/** The admin dashboard home (لوحة المعلومات): every store's orders, the best sellers and what needs attention. */
export class AdminDashboardOverviewResponseDto extends VendorDashboardOverviewResponseDto {
  @ApiProperty({
    type: [DashboardTopVendorResponseDto],
    description:
      'The five stores with the most sales over the window, biggest first (fewer when fewer sold).',
  })
  topVendors!: DashboardTopVendorResponseDto[];

  @ApiProperty({
    type: DashboardAttentionResponseDto,
    description: 'Needs your attention (تحتاج انتباهك).',
  })
  attention!: DashboardAttentionResponseDto;
}
