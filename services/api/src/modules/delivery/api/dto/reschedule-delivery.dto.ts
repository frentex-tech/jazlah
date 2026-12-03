import { ApiProperty } from '@nestjs/swagger';
import { IsISO8601, Matches } from 'class-validator';
export class RescheduleDeliveryDto {
  @ApiProperty({
    format: 'date',
    description:
      'New available Riyadh fulfilment day. Only ready or delivery_failed delivery orders.',
    example: '2026-12-06',
  })
  @IsISO8601({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date!: string;
}
