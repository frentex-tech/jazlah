import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsString,
  IsUUID,
  Length,
} from 'class-validator';
import { trimText } from '@common/dto/trim-text';
export class CreateCodSettlementDto {
  @ApiProperty({
    example: 'manual',
    description: 'One recorded delivery provider for this batch.',
    maxLength: 80,
  })
  @Transform(trimText)
  @IsString()
  @Length(1, 80)
  provider!: string;
  @ApiProperty({
    example: 'MANUAL-2026-12-001',
    description: 'Unique provider settlement reference.',
    maxLength: 120,
  })
  @Transform(trimText)
  @IsString()
  @Length(1, 120)
  reference!: string;
  @ApiProperty({
    example: '2026-12',
    description: 'Provider period label (free text, e.g. 2026-12).',
    maxLength: 120,
  })
  @Transform(trimText)
  @IsString()
  @Length(1, 120)
  period!: string;
  @ApiProperty({
    example: ['7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b'],
    type: [String],
    format: 'uuid',
    minItems: 1,
    maxItems: 500,
    uniqueItems: true,
    description:
      'Delivered COD shipments not reserved by another batch. Totals are computed by the server.',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(500)
  @ArrayUnique()
  @IsUUID(undefined, { each: true })
  shipmentIds!: string[];
}
