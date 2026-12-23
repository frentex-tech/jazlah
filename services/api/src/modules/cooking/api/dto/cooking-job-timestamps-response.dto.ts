import { ApiProperty } from '@nestjs/swagger';

/** A cooking job's step times (UTC); each null until it happens. */
export class CookingJobTimestampsResponseDto {
  @ApiProperty({
    type: Date,
    nullable: true,
    example: '2026-12-24T06:00:00.000Z',
    description:
      'When a kitchen was (last) given the job (UTC); null until then.',
  })
  assignedAt!: Date | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: '2026-12-24T06:00:00.000Z',
    description:
      'When the order moved to preparing (Jazlah prepares the meat) (UTC); null until then.',
  })
  meatPreparingAt!: Date | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: null,
    description:
      'When Jazlah sent the meat to the kitchen (UTC); null until then.',
  })
  meatSentAt!: Date | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: null,
    description: 'When the kitchen received the meat (UTC); null until then.',
  })
  meatReceivedAt!: Date | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: null,
    description: 'When the kitchen started cooking (UTC); null until then.',
  })
  cookingAt!: Date | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: null,
    description: 'When the kitchen marked it ready (UTC); null until then.',
  })
  readyAt!: Date | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: null,
    description: 'When the courier picked it up (UTC); null until then.',
  })
  pickedUpAt!: Date | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: null,
    description: 'When the order was delivered (UTC); null until then.',
  })
  deliveredAt!: Date | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: null,
    description:
      'When the job was cancelled with its order (UTC); null until then.',
  })
  cancelledAt!: Date | null;
}
