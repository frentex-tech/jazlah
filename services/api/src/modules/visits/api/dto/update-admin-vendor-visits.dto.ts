import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsInt,
  IsOptional,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { VisitFarmDto } from './visit-farm.dto';

/** An admin's change to a vendor's visits (§5.4): only `visitsEnabled` is required; a field left out stays. */
export class UpdateAdminVendorVisitsDto {
  @ApiProperty({
    example: true,
    description: 'Whether the vendor offers visits (with a farm set).',
  })
  @IsBoolean()
  visitsEnabled!: boolean;

  @ApiPropertyOptional({
    type: 'integer',
    minimum: 0,
    maximum: 100000,
    example: 5000,
    description:
      'The visit fee per booking in halalas, VAT included, 0 (free) to 100000.',
  })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100000)
  visitFeeHalalas?: number;

  @ApiPropertyOptional({
    example: true,
    description:
      'Whether a paid fee comes off the price of an animal registered from the visit, once.',
  })
  @IsOptional()
  @IsBoolean()
  feeCreditAvailable?: boolean;

  @ApiPropertyOptional({
    type: VisitFarmDto,
    nullable: true,
    description: 'The farm; null removes it; left out, it stays.',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => VisitFarmDto)
  farm?: VisitFarmDto | null;
}
