import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsISO8601, IsString, Length } from 'class-validator';
import { trimText } from '@common/dto/trim-text';

/** The bank transfer that settled a payout. */
export class MarkPayoutPaidDto {
  @ApiProperty({
    minLength: 3,
    maxLength: 100,
    example: 'TRX-20261213-0091',
    description: 'The bank’s transfer reference, 3 to 100 characters; trimmed.',
  })
  @Transform(trimText)
  @IsString()
  @Length(3, 100)
  transferRef!: string;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-13T09:30:00.000Z',
    description: 'When the transfer was made (UTC); not in the future.',
  })
  @IsISO8601({ strict: true })
  paidAt!: string;
}
