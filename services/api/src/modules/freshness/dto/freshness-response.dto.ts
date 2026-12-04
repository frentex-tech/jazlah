import { ApiProperty } from '@nestjs/swagger';
import { FreshnessMediaResponseDto } from './freshness-media-response.dto';
export class FreshnessResponseDto {
  @ApiProperty({
    format: 'uuid',
    description: 'Order this proof documents.',
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
  })
  orderId!: string;
  @ApiProperty({
    type: Date,
    description: 'Recorded slaughter time (UTC).',
    example: '2026-12-03T08:00:00.000Z',
  })
  slaughteredAt!: Date;
  @ApiProperty({
    type: [String],
    format: 'uuid',
    description: 'Proof files in display order.',
    example: ['7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b'],
  })
  mediaIds!: string[];
  @ApiProperty({
    type: [FreshnessMediaResponseDto],
    description: 'Private photo/video download links.',
  })
  media!: FreshnessMediaResponseDto[];
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Veterinarian name; null without one.',
    example: null,
  })
  vetName!: string | null;
  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'Veterinarian stamp image; null without one.',
    example: null,
  })
  vetStampMediaId!: string | null;
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Short-lived private stamp download URL; null without one.',
    example: null,
  })
  vetStampUrl!: string | null;
}
