import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';

/** Whose season days to read, and for which product. */
export class PublicAdhaDaysQueryDto {
  @ApiProperty({
    format: 'uuid',
    example: '7e1f2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b',
    description:
      'The vendor (UUID); required. Missing or not a UUID: VALIDATION_FAILED. Not an active vendor: NOT_FOUND.',
  })
  @IsUUID()
  vendorId!: string;

  @ApiPropertyOptional({
    format: 'uuid',
    example: '3f2e1d0c-9b8a-4c7d-8e6f-5a4b3c2d1e0f',
    description:
      'One of the vendor’s visible Adha products (UUID): `cuts` are then its own. Not a UUID: VALIDATION_FAILED; not such a product (none is while the phase is closed): NOT_FOUND.',
  })
  @IsOptional()
  @IsUUID()
  productId?: string;
}
