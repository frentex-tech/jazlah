import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsISO8601, IsOptional } from 'class-validator';

/** When to send a draft. */
export class SendCampaignDto {
  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    example: '2026-12-19T15:00:00.000Z',
    description:
      'When to send it (UTC), in the future; left out: now. A time in the quiet hours (23:00–09:00 Riyadh) moves to 09:00.',
  })
  @IsOptional()
  @IsISO8601({ strict: true })
  scheduledAt?: string;
}
