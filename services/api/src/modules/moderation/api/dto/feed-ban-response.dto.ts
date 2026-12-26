import { ApiProperty } from '@nestjs/swagger';
import { ModerationUserResponseDto } from './moderation-user-response.dto';

/** A customer's feed ban state (contract §5.5); the ban fields are null while not banned. */
export class FeedBanResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091',
    description: 'The customer (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'مؤسسة السهل للأعلاف',
    description: 'Their name; null when they have none.',
  })
  name!: string | null;

  @ApiProperty({
    example: '+966500000001',
    description: 'Their mobile number, E.164.',
  })
  phone!: string;

  @ApiProperty({
    example: true,
    description: 'Whether they are an approved feed seller.',
  })
  isFeedSeller!: boolean;

  @ApiProperty({ example: true, description: 'Whether they are banned now.' })
  feedBanned!: boolean;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-11-11T07:10:00.000Z',
    description: 'When they were banned (UTC); null while not banned.',
  })
  feedBannedAt!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'احتيال متكرر',
    description: 'The reason they were told; null while not banned.',
  })
  feedBanReason!: string | null;

  @ApiProperty({
    type: ModerationUserResponseDto,
    nullable: true,
    description: 'The staff member who banned them; null while not banned.',
  })
  bannedBy!: ModerationUserResponseDto | null;

  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    example: 'c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f',
    description:
      'The report the ban came from; null for a ban without a report or while not banned.',
  })
  reportId!: string | null;
}
