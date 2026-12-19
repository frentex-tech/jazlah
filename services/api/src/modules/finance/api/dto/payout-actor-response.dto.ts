import { ApiProperty } from '@nestjs/swagger';

/** The staff member who marked a payout paid. */
export class PayoutActorResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '0b5c7d2e-0000-4000-8000-000000000003',
    description: 'Their user id.',
  })
  id!: string;

  @ApiProperty({
    example: 'سارة',
    description: 'Their name; empty when unknown.',
  })
  name!: string;
}
