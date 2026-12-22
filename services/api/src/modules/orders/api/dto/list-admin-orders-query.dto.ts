import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsUUID } from 'class-validator';
import { ListVendorOrdersQueryDto } from './list-vendor-orders-query.dto';

/** Every order, filtered. */
export class ListAdminOrdersQueryDto extends ListVendorOrdersQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description: 'Only this vendor’s orders (UUID).',
  })
  @IsOptional()
  @IsUUID()
  vendorId?: string;

  @ApiPropertyOptional({
    enum: ['true', 'false'],
    example: 'true',
    description:
      '`true`: the «بانتظار الاسترداد» view, only returned or cancelled orders with something still refundable (`refundPendingHalalas` > 0 on each item, as `refundableHalalas` on their detail; refund them with POST …/orders/{id}/refund), paged like the rest. Combines with the other filters. Left out or `false`: every order.',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  refundPending?: boolean;
}
