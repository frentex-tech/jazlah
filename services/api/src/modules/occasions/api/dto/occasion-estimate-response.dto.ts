import { ApiProperty } from '@nestjs/swagger';
import type { OccasionReviewReason } from '../../domain/occasion-review-reason.type';
import { OccasionBreakdownEntryResponseDto } from './occasion-breakdown-entry-response.dto';
import { OccasionLineResponseDto } from './occasion-line-response.dto';

/** The price of a request before it is sent («ملخص الطلب»); nothing is stored. */
export class OccasionEstimateResponseDto {
  @ApiProperty({
    type: [OccasionLineResponseDto],
    description:
      'The lines priced, each with `id` null, the defaults filled in.',
  })
  lines!: OccasionLineResponseDto[];

  @ApiProperty({
    type: [OccasionBreakdownEntryResponseDto],
    description: 'The price breakdown («ملخص السعر»).',
  })
  breakdown!: OccasionBreakdownEntryResponseDto[];

  @ApiProperty({
    type: 'integer',
    example: 302_500,
    description: 'The estimate, halalas, VAT included: the lines + delivery.',
  })
  totalHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 39_457,
    description: 'The VAT inside it (15/115, half up); informational.',
  })
  vatHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 30,
    description: 'The deposit’s share now, percent.',
  })
  depositPct!: number;

  @ApiProperty({
    type: 'integer',
    example: 90_750,
    description: 'The deposit at this estimate, halalas.',
  })
  depositHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 211_750,
    description: 'The balance at this estimate, halalas.',
  })
  balanceHalalas!: number;

  @ApiProperty({
    example: false,
    description:
      'Whether sending it waits for an admin quote («سيتم مراجعة طلبك وتسعيره») instead of being quoted at once.',
  })
  needsQuote!: boolean;

  @ApiProperty({
    enum: ['carcasses', 'amount', 'notes'],
    enumName: 'OccasionEstimateReviewReason',
    nullable: true,
    example: null,
    description:
      'Why it would wait: `carcasses` or `amount` (notes are not part of an estimate); null when it would not.',
  })
  reviewReason!: Exclude<OccasionReviewReason, 'change_request'> | null;
}
