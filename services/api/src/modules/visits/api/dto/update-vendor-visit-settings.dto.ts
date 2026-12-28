import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsDefined,
  IsInt,
  Max,
  Min,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { VisitFarmDto } from './visit-farm.dto';

/** The vendor's visit settings; every field is required (§5.3). `visitsEnabled` is the admin's. */
export class UpdateVendorVisitSettingsDto {
  @ApiProperty({
    type: 'integer',
    minimum: 0,
    maximum: 100000,
    example: 5000,
    description:
      'The visit fee per booking in halalas, VAT included, 0 (free) to 100000.',
  })
  @IsInt()
  @Min(0)
  @Max(100000)
  visitFeeHalalas!: number;

  @ApiProperty({
    example: true,
    description:
      'Whether a paid fee comes off the price of an animal registered from the visit, once.',
  })
  @IsBoolean()
  feeCreditAvailable!: boolean;

  @ApiProperty({
    type: VisitFarmDto,
    nullable: true,
    description: 'The farm; null takes the vendor off the public list.',
  })
  @IsDefined()
  @ValidateIf((_object, value) => value !== null)
  @ValidateNested()
  @Type(() => VisitFarmDto)
  farm!: VisitFarmDto | null;
}
