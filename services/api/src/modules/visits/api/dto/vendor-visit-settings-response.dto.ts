import { ApiProperty } from '@nestjs/swagger';
import { VisitFarmResponseDto } from './visit-farm-response.dto';

/** A vendor's visit settings (§3.5). */
export class VendorVisitSettingsResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '6f1c2a8e-4b1d-4c3e-9a77-1d2e3f405060',
    description: 'The vendor.',
  })
  vendorId!: string;

  @ApiProperty({
    example: true,
    description: 'Whether the admin turned visits on for the vendor.',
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
    description:
      'Whether a paid fee comes off the price of an animal registered from the visit, once.',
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
    description:
      'Whether customers can see and book the vendor now: visits on, a farm set and the vendor active.',
  })
  offered!: boolean;
}
