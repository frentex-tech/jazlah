import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsISO8601, IsOptional, IsUUID, Matches } from 'class-validator';
export class RescheduleDeliveryDto {
  @ApiProperty({
    format: 'date',
    description:
      'New available Riyadh fulfilment day. Only ready or delivery_failed delivery orders. An Eid al-Adha order: a season day.',
    example: '2026-12-06',
  })
  @IsISO8601({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date!: string;

  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'An Eid al-Adha order’s new slot, one of `date`’s (`slots` of GET /v1/admin/orders/{id}/reschedule-days): required for it (ADHA_SLOT_REQUIRED `missing`, `notOnDate`), refused for any other order (`notAdhaCart`). Its own slot again is RESCHEDULE_SAME_DAY.',
    example: 'a1b2c3d4-0000-4000-8000-000000000002',
  })
  @IsOptional()
  @IsUUID()
  slotId?: string;
}
