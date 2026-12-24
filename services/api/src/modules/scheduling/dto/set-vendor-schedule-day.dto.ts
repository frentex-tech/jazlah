import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

/** One day a vendor opens or closes. */
export class SetVendorScheduleDayDto {
  @ApiProperty({
    example: false,
    description: 'Whether the store takes orders for that day.',
  })
  @IsBoolean()
  isOpen!: boolean;
}
