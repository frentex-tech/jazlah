import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { VisitFarmResponseDto } from './visit-farm-response.dto';

/** A vendor with its visit fields, as the admin list shows it (§5.4). */
export class AdminVisitVendorResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '6f1c2a8e-4b1d-4c3e-9a77-1d2e3f405060',
    description: 'The vendor.',
  })
  vendorId!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The store name.',
  })
  name!: LocalizedTextResponseDto;

  @ApiProperty({
    example: true,
    description: 'Whether it is the platform’s own store.',
  })
  isPlatform!: boolean;

  @ApiProperty({
    enum: ['active', 'suspended'],
    example: 'active',
    description: 'The vendor status; a suspended vendor is never offered.',
  })
  status!: 'active' | 'suspended';

  @ApiProperty({
    example: true,
    description: 'Whether visits are on for the vendor.',
  })
  visitsEnabled!: boolean;

  @ApiProperty({
    type: 'integer',
    example: 5000,
    description:
      'The visit fee per booking in halalas, VAT included; 0 is free.',
  })
  visitFeeHalalas!: number;

  @ApiProperty({
    example: true,
    description: 'Whether a paid fee comes off an animal’s price, once.',
  })
  feeCreditAvailable!: boolean;

  @ApiProperty({
    type: VisitFarmResponseDto,
    nullable: true,
    description: 'The farm; null until set.',
  })
  farm!: VisitFarmResponseDto | null;

  @ApiProperty({
    example: true,
    description: 'Whether customers can see and book the vendor now.',
  })
  offered!: boolean;
}
