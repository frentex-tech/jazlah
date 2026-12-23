import { ApiProperty } from '@nestjs/swagger';

/** An Eid al-Adha order's slot and the customer's cancel deadline (ADH-API-1 #131, contract §4.6). */
export class OrderAdhaResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'a1b2c3d4-0000-4000-8000-000000000002',
    description: 'The season slot the order holds (UUID).',
  })
  slotId!: string;

  @ApiProperty({
    example: '13:00',
    description: 'The slot’s start, `HH:mm`, Riyadh time.',
  })
  slotStart!: string;

  @ApiProperty({
    example: '17:00',
    description: 'The slot’s end, `HH:mm`, Riyadh time.',
  })
  slotEnd!: string;

  @ApiProperty({
    type: Date,
    example: '2027-05-14T10:00:00.000Z',
    description:
      'Until when the customer may cancel (UTC): the slot’s start on the order’s day, Riyadh, minus the season’s `cancelUntilHoursBefore`. Customer app: show «يمكنك الإلغاء حتى {cancelUntil formatted}». After it, cancelling is ADHA_CANCEL_WINDOW_CLOSED and `canCancel` is false.',
  })
  cancelUntil!: Date;
}
