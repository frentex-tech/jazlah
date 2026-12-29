import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsDefined,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  ValidateNested,
} from 'class-validator';
import { trimText } from '@common/dto/trim-text';
import { PRODUCT_PACKAGINGS } from '@modules/catalog';
import { AnimalFulfilmentInputDto } from './animal-fulfilment-input.dto';

/** The slaughter choices of an animal order: what the quote prices and the schedule places (animals.md §4.3). */
export class AnimalQuoteRequestDto {
  @ApiProperty({
    type: AnimalFulfilmentInputDto,
    description: 'How and on which day it is received.',
  })
  @IsDefined()
  @ValidateNested()
  @Type(() => AnimalFulfilmentInputDto)
  fulfilment!: AnimalFulfilmentInputDto;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    example: '1b2c3d4e-5f6a-4b7c-8d9e-0f1a2b3c4d5e',
    description:
      'The cutting style (`cuttingStyles[].id` of the options); null or left out: none.',
  })
  @IsOptional()
  @IsUUID()
  cuttingStyleId?: string | null;

  @ApiPropertyOptional({
    enum: PRODUCT_PACKAGINGS,
    enumName: 'ProductPackaging',
    nullable: true,
    example: 'vacuum',
    description:
      'The packaging (`packagings[].packaging` of the options); null or left out: none.',
  })
  @IsOptional()
  @IsIn(PRODUCT_PACKAGINGS)
  packaging?: (typeof PRODUCT_PACKAGINGS)[number] | null;

  @ApiPropertyOptional({
    type: [String],
    format: 'uuid',
    example: ['4d5e6f7a-8b9c-4d0e-9f1a-2b3c4d5e6f7a'],
    description:
      'The "without" items (`exclusionItems[].id` of the options), each once, at most 20; left out: none.',
  })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(20)
  @ArrayUnique()
  @IsUUID('all', { each: true })
  exclusionItemIds?: string[];

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: 'بدون رأس',
    description:
      'A note for the store, up to 500 characters; null or left out: none.',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @Length(1, 500)
  notes?: string | null;
}
