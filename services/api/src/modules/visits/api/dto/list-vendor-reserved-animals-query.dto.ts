import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';
import { ListReservedAnimalsQueryDto } from './list-reserved-animals-query.dto';

/** The vendor's animals, optionally of one status or one booking. */
export class ListVendorReservedAnimalsQueryDto extends ListReservedAnimalsQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    example: '8a1b2c3d-0000-4e5f-8a9b-0c1d2e3f4a5b',
    description:
      'Only animals registered from this visit booking (UUID); omit for all.',
  })
  @IsOptional()
  @IsUUID()
  bookingId?: string;
}
