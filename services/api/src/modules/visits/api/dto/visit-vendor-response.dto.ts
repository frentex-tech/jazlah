import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { VisitFarmResponseDto } from './visit-farm-response.dto';

/** A vendor offering visits (§3.3, `VisitVendorDto`). */
export class VisitVendorResponseDto {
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
    type: String,
    nullable: true,
    example: 'https://cdn.jazla-sa.com/vendors/6f1c2a8e/cover.jpg',
    description:
      'The store cover photo (the public vendor’s `coverUrl`); null without one.',
  })
  coverImageUrl!: string | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 4.6,
    description:
      'The average store stars, one decimal; null before the first rating and while `features.ratings` is off.',
  })
  ratingAverage!: number | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 128,
    description:
      'How many ratings `ratingAverage` averages; null before the first rating and while `features.ratings` is off.',
  })
  ratingCount!: number | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: null,
    description: 'The store city; null for the platform store.',
  })
  city!: string | null;

  @ApiProperty({
    example: true,
    description: 'Whether it is the platform’s own store.',
  })
  isPlatform!: boolean;

  @ApiProperty({
    type: 'integer',
    example: 5000,
    description:
      'The visit fee per booking in halalas, VAT included; 0: free, no payment step.',
  })
  visitFeeHalalas!: number;

  @ApiProperty({
    example: true,
    description:
      'Whether a paid fee comes off the price of an animal registered from the visit, once.',
  })
  feeCreditAvailable!: boolean;

  @ApiProperty({
    type: VisitFarmResponseDto,
    description: 'The farm; `instructions` and `phone` are null here.',
  })
  farm!: VisitFarmResponseDto;
}
