import { ApiProperty } from '@nestjs/swagger';

/** When a product cooked for an order placed now can arrive (KIT-API-1, contract §5.5). */
export class CookAvailabilityResponseDto {
  @ApiProperty({
    format: 'date',
    example: '2026-12-24',
    description:
      'The earliest Riyadh day (`yyyy-MM-dd`) cooked food ordered now can be delivered.',
  })
  earliestDate!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '18:00',
    description:
      'The time of day (`HH:mm`, Riyadh) cooked orders must be placed by for the soonest day the rules allow; null when there is no cut-off.',
  })
  sameDayCutoff!: string | null;
}
