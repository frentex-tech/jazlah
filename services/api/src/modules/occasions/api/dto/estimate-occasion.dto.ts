import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsDefined,
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { TimeWindowDto } from '@common/dto/time-window.dto';
import { trimText } from '@common/dto/trim-text';
import type { OccasionFulfilment } from '../../domain/occasion-fulfilment.type';
import { OCCASION_FULFILMENTS } from '../../domain/occasion-fulfilments.constants';
import { OccasionLineInputDto } from './occasion-line-input.dto';

/**
 * A request to price before sending it (`/estimate`, contract §5.1): only `lines` is
 * required, so the app can price the details step before the day and place are picked;
 * every other field is checked only when sent, as `POST` checks it.
 */
export class EstimateOccasionDto {
  @ApiPropertyOptional({
    format: 'uuid',
    example: '5d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10',
    description:
      'The occasion type (`GET /v1/public/occasions/types`); optional; VALIDATION_FAILED `exists` for an unknown one.',
  })
  @IsOptional()
  @IsUUID()
  typeId?: string;

  @ApiPropertyOptional({
    minLength: 2,
    maxLength: 80,
    example: 'أبو خالد',
    description:
      'The host’s name («اسم صاحب المناسبة»), 2 to 80 characters; trimmed; optional.',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @Length(2, 80)
  hostName?: string;

  @ApiPropertyOptional({
    type: 'integer',
    nullable: true,
    minimum: 1,
    maximum: 5000,
    example: 60,
    description: 'How many guests («عدد الضيوف»), 1 to 5000; optional.',
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(5000)
  guestCount?: number | null;

  @ApiPropertyOptional({
    example: '2027-01-14',
    description:
      'The event’s Riyadh day, `yyyy-MM-dd`; optional. When sent, checked as on `POST` (DAY_NOT_AVAILABLE or DAY_FULL); when left out, no day is checked.',
  })
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/, { message: 'isCalendarDate' })
  @IsISO8601({ strict: true })
  eventDate?: string;

  @ApiPropertyOptional({
    type: TimeWindowDto,
    description:
      'The arrival window; optional. When sent, one of the availability’s `arrivalWindows` (VALIDATION_FAILED `isArrivalWindow` otherwise).',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => TimeWindowDto)
  window?: TimeWindowDto;

  @ApiPropertyOptional({
    enum: OCCASION_FULFILMENTS,
    enumName: 'OccasionFulfilment',
    example: 'delivery',
    default: 'delivery',
    description:
      '`delivery` (the default) or `pickup`. Delivery is priced at the delivery fee with or without `addressId`, pickup at 0.',
  })
  @IsOptional()
  @IsIn(OCCASION_FULFILMENTS)
  fulfilment?: OccasionFulfilment;

  @ApiPropertyOptional({
    format: 'uuid',
    example: 'c3d1e2f3-0a4b-4c5d-9e6f-7a8b9c0d1e2f',
    description:
      'One of the customer’s saved addresses; optional. When sent for delivery: NOT_FOUND for another’s, ADDRESS_NOT_COVERED outside every zone; ignored for pickup.',
  })
  @IsOptional()
  @IsUUID()
  addressId?: string;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: 300,
    example: 'استراحة الياسمين، البوابة الشرقية',
    description:
      'A note on the place («وصف المكان»), up to 300 characters; trimmed; optional; it does not send the request for review.',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @MaxLength(300)
  locationNote?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: 500,
    example: null,
    description:
      'Notes for us («ملاحظات»), up to 500 characters; trimmed; optional. Any notes mean `POST` waits for an admin quote (`needsQuote`, `reviewReason: notes`).',
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @MaxLength(500)
  notes?: string | null;

  @ApiProperty({
    type: [OccasionLineInputDto],
    minItems: 1,
    maxItems: 10,
    description: 'The lines, 1 to 10; the only required field.',
  })
  @IsDefined()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(10)
  @ValidateNested({ each: true })
  @Type(() => OccasionLineInputDto)
  lines!: OccasionLineInputDto[];
}
