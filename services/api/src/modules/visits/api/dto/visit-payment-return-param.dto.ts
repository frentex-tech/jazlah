import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID } from 'class-validator';

/** Path parameters of the visit fee browser payment return route. */
export class VisitPaymentReturnParamDto {
  @ApiProperty({ description: 'Hosted payment provider.', example: 'geidea' })
  @IsString()
  provider!: string;

  @ApiProperty({
    format: 'uuid',
    description: 'The visit booking, for the authenticated lookup.',
    example: '0b8f3d6c-2a4e-4f1b-8c9d-7e6f5a4b3c21',
  })
  @IsUUID()
  bookingId!: string;

  @ApiProperty({
    description: 'Storefront language. Falls back to Arabic.',
    example: 'en',
  })
  @IsString()
  locale!: string;
}
