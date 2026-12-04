import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsISO8601, Matches, ValidateIf } from 'class-validator';
export class StartPreparingOrderDto {
  @ApiPropertyOptional({
    format: 'date-time',
    example: '2026-12-03T09:00:00.000Z',
    description:
      'Actual slaughter time with timezone, not in the future. Required for orders containing carcasses.',
  })
  @ValidateIf((_dto, value) => value !== undefined)
  @IsISO8601({ strict: true })
  @Matches(/T.*(?:Z|[+-]\d{2}:\d{2})$/)
  slaughteredAt?: string;
}
