import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
} from 'class-validator';

/** The day (and store) of the orders board. */
export class OrderBoardQueryDto {
  @ApiProperty({
    format: 'date',
    example: '2026-12-20',
    description: 'The fulfilment day, Riyadh, `yyyy-MM-dd`.',
  })
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'isCalendarDate' })
  @IsISO8601({ strict: true })
  date!: string;

  @ApiPropertyOptional({
    format: 'uuid',
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description: 'Only this vendor’s orders (UUID).',
  })
  @IsOptional()
  @IsUUID()
  vendorId?: string;
}
