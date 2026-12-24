import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { COOKING_STAGES } from '../../domain/cooking-job-lookups.constants';
import { AdminCookingJobResponseDto } from './admin-cooking-job-response.dto';
import { CookingStageEntryResponseDto } from './cooking-stage-entry-response.dto';

/**
 * The cooking job on an order's detail (contract kitchens.md §5.6). One shape for every
 * audience, as the order detail is: the customer's steps, and the whole job in `job` for
 * admins and the store only.
 */
export class OrderCookingJobResponseDto {
  @ApiProperty({
    enum: COOKING_STAGES,
    enumName: 'CookingStage',
    example: 'cooking',
    description:
      'The current step: يتجهّز اللحم في جزلة، في المطبخ، يُطبخ الآن، جاهز، في الطريق إليك; `cancelled` shows the order’s cancelled state instead.',
  })
  stage!: (typeof COOKING_STAGES)[number];

  @ApiProperty({
    type: LocalizedTextResponseDto,
    nullable: true,
    description:
      'The kitchen cooking it; null while unassigned. All the customer learns of the kitchen.',
  })
  kitchenName!: LocalizedTextResponseDto | null;

  @ApiProperty({
    type: Date,
    example: '2026-12-24T13:00:00.000Z',
    description: 'When it is due (UTC).',
  })
  dueAt!: Date;

  @ApiProperty({
    type: [CookingStageEntryResponseDto],
    description:
      'The five steps in order (`preparing`, `at_kitchen`, `cooking`, `ready`, `on_the_way`), each with when it was reached.',
  })
  stages!: CookingStageEntryResponseDto[];

  @ApiProperty({
    type: AdminCookingJobResponseDto,
    nullable: true,
    description:
      'Admin and store responses: the whole job, as GET /v1/admin/cooking-jobs/{id} answers it; always null in the customer app.',
  })
  job!: AdminCookingJobResponseDto | null;
}
