import { ApiProperty } from '@nestjs/swagger';

/** Who applied to sell on the feed (contract §5.2 `applicant`). */
export class SellerApplicantResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '2b3c4d5e-6f70-4812-9a3b-4c5d6e7f8091',
    description: 'The customer (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'سلطان القحطاني',
    description: 'Their name; null when they have none.',
  })
  name!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '+966500000001',
    description:
      'Their mobile number, E.164. Null when the account has none (deleted).',
  })
  phone!: string | null;

  @ApiProperty({
    example: false,
    description: 'Whether they are an approved feed seller.',
  })
  isFeedSeller!: boolean;

  @ApiProperty({
    example: false,
    description: 'Whether they are banned from the feed now.',
  })
  feedBanned!: boolean;
}
