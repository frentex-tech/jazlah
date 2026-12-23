import { ApiProperty } from '@nestjs/swagger';

/** A user of a kitchen's panel. */
export class KitchenUserResponseDto {
  @ApiProperty({
    format: 'uuid',
    description: 'The user (UUID).',
    example: '1b2c3d4e-0000-4000-8000-000000000001',
  })
  id!: string;

  @ApiProperty({
    description: 'Their name, as the admin gave it.',
    example: 'سالم العتيبي',
  })
  name!: string;

  @ApiProperty({
    description: 'Their mobile, masked.',
    example: '+966*******67',
  })
  phone!: string;

  @ApiProperty({
    description: 'False: signing in is refused and their sessions have ended.',
    example: true,
  })
  isActive!: boolean;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description:
      'Their last sign-in to the kitchen panel (UTC); null if never.',
    example: null,
  })
  lastSignInAt!: Date | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    description: 'When they were first invited (UTC).',
    example: '2026-12-23T08:00:00.000Z',
  })
  invitedAt!: Date;
}
