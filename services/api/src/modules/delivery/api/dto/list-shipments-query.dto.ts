import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
} from 'class-validator';
import { MaxDayRange } from '@common/decorators/max-day-range.decorator';
import { PageQueryDto } from '@common/dto/page-query.dto';
import { SHIPMENT_STATUSES } from '../../domain/shipment-statuses.constants';
import type { ShipmentStatus } from '../../domain/shipment-status.type';

/** Shipments, filtered; vendor scoping always applies. */
export class ListShipmentsQueryDto extends PageQueryDto {
  @ApiPropertyOptional({
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    format: 'uuid',
    description: 'Only shipments of this order; vendor scoping always applies.',
  })
  @IsOptional()
  @IsUUID()
  orderId?: string;

  @ApiPropertyOptional({
    type: String,
    example: 'assigned,in_transit',
    description: `Comma-separated statuses (any of: ${SHIPMENT_STATUSES.join(', ')}): only shipments in one of them.`,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.split(',').map((s) => s.trim()) : value,
  )
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(SHIPMENT_STATUSES.length)
  @IsIn(SHIPMENT_STATUSES, { each: true })
  status?: ShipmentStatus[];

  @ApiPropertyOptional({
    format: 'date',
    example: '2026-12-01',
    description:
      'Only shipments whose order is delivered from this Riyadh day, `yyyy-MM-dd`.',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'isCalendarDate' })
  @IsISO8601({ strict: true })
  from?: string;

  @ApiPropertyOptional({
    format: 'date',
    example: '2026-12-31',
    description:
      'Only shipments whose order is delivered up to this Riyadh day, included, `yyyy-MM-dd`; not before `from` (VALIDATION_FAILED).',
  })
  @IsOptional()
  @MaxDayRange('from')
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'isCalendarDate' })
  @IsISO8601({ strict: true })
  to?: string;
}
