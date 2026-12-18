import { ApiProperty } from '@nestjs/swagger';
import { PointsTransactionResponseDto } from './points-transaction-response.dto';

/** One page of points movements, newest first. */
export class PointsTransactionPageResponseDto {
  @ApiProperty({
    type: [PointsTransactionResponseDto],
    description: 'The movements on this page.',
  })
  items!: PointsTransactionResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJjIjoiMjAyNi0xMS0yMlQwOTowMDowMC4wMDBaIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
