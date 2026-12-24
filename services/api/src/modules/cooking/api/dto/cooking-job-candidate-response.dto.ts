import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** A kitchen the admin may give a cooking job to, with why it fits or not. */
export class CookingJobCandidateResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '3c4d5e6f-0000-4000-8000-000000000002',
    description: 'The kitchen (UUID): send it as `kitchenId` to assign.',
  })
  kitchenId!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The kitchen name in Arabic and English.',
  })
  name!: LocalizedTextResponseDto;

  @ApiProperty({
    // Written out, as auth's KitchenSummaryResponseDto does: importing the kitchens
    // module here closes an import cycle (orders → cooking → kitchens → staff → orders).
    enum: ['active', 'paused'],
    enumName: 'KitchenStatus',
    example: 'active',
    description: 'The kitchen’s status; a paused one takes no new job.',
  })
  status!: 'active' | 'paused';

  @ApiProperty({
    type: 'integer',
    example: 28,
    description:
      'Capacity left on the job’s day: daily capacity less what is booked.',
  })
  remaining!: number;

  @ApiProperty({
    example: true,
    description: 'Whether it serves the zone of the delivery address.',
  })
  servesZone!: boolean;

  @ApiProperty({
    example: true,
    description: 'Whether it cooks every dish of the job.',
  })
  cooksDishes!: boolean;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 4.2,
    description:
      'Straight-line distance from the kitchen to the delivery address, in km; null without an address point.',
  })
  distanceKm!: number | null;

  @ApiProperty({
    example: true,
    description:
      'True when it can take the job now: `active`, `servesZone`, `cooksDishes` and `remaining` at least the job’s quantity.',
  })
  available!: boolean;
}
