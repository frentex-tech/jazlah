import { ApiProperty } from '@nestjs/swagger';
import { IsISO8601 } from 'class-validator';

/**
 * Which submission of a product an admin reviewed: the `submittedAt` the product (or its
 * review queue item) showed. A product sent again after a rejection has a new one, so a
 * decision made on a screen showing the earlier submission is refused.
 */
export class ReviewedSubmissionDto {
  @ApiProperty({
    description:
      'The `submittedAt` of the product as the admin reviewed it (ISO 8601, as returned). If the vendor has submitted the product again since, the decision is refused with PRODUCT_CHANGE_REQUEST_SUPERSEDED: reload and review the new submission.',
    format: 'date-time',
    example: '2026-11-30T10:15:00.000Z',
  })
  @IsISO8601({ strict: true })
  submittedAt!: string;
}
