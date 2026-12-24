import { ApiProperty } from '@nestjs/swagger';
import { COOKING_STAGES } from '../../domain/cooking-job-lookups.constants';

/** One of the customer's five cooking steps and when it was reached. */
export class CookingStageEntryResponseDto {
  @ApiProperty({
    enum: COOKING_STAGES,
    enumName: 'CookingStage',
    example: 'cooking',
    description: 'The step.',
  })
  stage!: (typeof COOKING_STAGES)[number];

  @ApiProperty({
    type: Date,
    nullable: true,
    example: '2026-12-24T09:40:00.000Z',
    description: 'When it was reached (UTC); null until then.',
  })
  at!: Date | null;
}
