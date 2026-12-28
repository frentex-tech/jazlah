import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** The vendor of a booking (visits.md §3.4 `vendor`). */
export class VisitBookingVendorResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '6f1c2a8e-4b1d-4c3e-9a77-1d2e3f405060',
    description: 'The vendor.',
  })
  id!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The store name.',
  })
  name!: LocalizedTextResponseDto;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'https://cdn.jazla-sa.com/vendors/6f1c2a8e/logo.png',
    description: 'The store logo; null without one.',
  })
  logoUrl!: string | null;

  @ApiProperty({
    example: true,
    description: 'Whether it is the platform’s own store (Jazlah).',
  })
  isPlatform!: boolean;
}
