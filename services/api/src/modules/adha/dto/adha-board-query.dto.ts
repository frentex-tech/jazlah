import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';

/** Which vendor's board, if one. */
export class AdhaBoardQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    example: '7e1f2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b',
    description:
      'Only this vendor (UUID): capacities × 1 and only its bookings. Not a UUID: VALIDATION_FAILED.',
  })
  @IsOptional()
  @IsUUID()
  vendorId?: string;
}
