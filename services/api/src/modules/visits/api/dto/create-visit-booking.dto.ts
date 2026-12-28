import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, IsUUID, Min } from 'class-validator';
import { IsCalendarDate } from '@common/decorators/is-calendar-date.decorator';
import { IsTimeOfDay } from '@common/decorators/is-time-of-day.decorator';

/** A customer books a visit slot (visits.md §5.2). */
export class CreateVisitBookingDto {
  @ApiProperty({
    format: 'uuid',
    example: '6f1c2a8e-4b1d-4c3e-9a77-1d2e3f405060',
    description: 'The vendor visited.',
  })
  @IsUUID()
  vendorId!: string;

  @ApiProperty({
    example: '2027-01-07',
    description: 'The visit day (Riyadh), `yyyy-MM-dd`.',
  })
  @IsCalendarDate()
  date!: string;

  @ApiProperty({
    example: '16:00',
    description:
      'The slot’s start, `HH:mm` Riyadh, as the slots list gives it.',
  })
  @IsTimeOfDay()
  start!: string;

  @ApiProperty({
    minimum: 1,
    example: 3,
    description:
      'How many visitors, from 1; above `maxVisitorsPerBooking` it is VISIT_VISITORS_LIMIT (`details.max`).',
  })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  visitors!: number;

  @ApiPropertyOptional({
    enum: ['mada', 'card', 'wallet', 'applepay'],
    enumName: 'VisitPaymentMethod',
    example: 'card',
    description:
      'Required when the vendor’s fee is above 0 (VALIDATION_FAILED on `method`), ignored when free. `wallet` takes the whole fee (while the `wallet` flag is on); `applepay` is PAYMENT_METHOD_NOT_AVAILABLE until it ships.',
  })
  @IsOptional()
  @IsIn(['mada', 'card', 'wallet', 'applepay'])
  method?: 'mada' | 'card' | 'wallet' | 'applepay';

  @ApiPropertyOptional({
    enum: ['app', 'web'],
    example: 'app',
    description: 'Hosted payment return channel. Omit for the app WebView.',
  })
  @IsOptional()
  @IsIn(['app', 'web'])
  channel?: 'app' | 'web';

  @ApiPropertyOptional({
    enum: ['ar', 'en'],
    example: 'ar',
    description: 'Payment page language. Defaults to Arabic.',
  })
  @IsOptional()
  @IsIn(['ar', 'en'])
  locale?: 'ar' | 'en';
}
