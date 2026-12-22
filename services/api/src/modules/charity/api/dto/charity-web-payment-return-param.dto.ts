import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID } from 'class-validator';

/** Path parameters of the charity browser payment return route. */
export class CharityWebPaymentReturnParamDto {
  @ApiProperty({
    description: 'Hosted payment provider.',
    example: 'geidea',
  })
  @IsString()
  provider!: string;

  @ApiProperty({
    format: 'uuid',
    description: 'Charity contribution identifier for authenticated lookup.',
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
  })
  @IsUUID()
  contributionId!: string;

  @ApiProperty({
    description: 'Storefront language. Falls back to Arabic.',
    example: 'en',
  })
  @IsString()
  locale!: string;
}
