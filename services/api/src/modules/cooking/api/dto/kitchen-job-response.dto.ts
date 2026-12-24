import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import {
  COOKING_JOB_STATUSES,
  KITCHEN_BOARD_COLUMNS,
} from '../../domain/cooking-job-lookups.constants';
import { CookingCourierResponseDto } from './cooking-courier-response.dto';
import { CookingJobItemResponseDto } from './cooking-job-item-response.dto';
import { CookingJobTimestampsResponseDto } from './cooking-job-timestamps-response.dto';

/** A cooking job as its kitchen reads it (contract kitchens.md §5.8): never the customer's name, phone or address. */
export class KitchenJobResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '3c4d5e6f-0000-4000-8000-000000000001',
    description: 'The cooking job (UUID).',
  })
  id!: string;

  @ApiProperty({
    example: 'JZ-261224-0042',
    description: 'The order number (`JZ-yymmdd-nnnn`).',
  })
  orderNumber!: string;

  @ApiProperty({
    enum: COOKING_JOB_STATUSES,
    enumName: 'CookingJobStatus',
    example: 'meat_sent',
    description: 'Where the job is (§3).',
  })
  status!: (typeof COOKING_JOB_STATUSES)[number];

  @ApiProperty({
    enum: KITCHEN_BOARD_COLUMNS,
    enumName: 'KitchenBoardColumn',
    nullable: true,
    example: 'new',
    description:
      'The board column (جديد، قيد الطبخ، جاهز، تم التسليم); null for a cancelled job, which shows only under «المنتهية».',
  })
  boardColumn!: (typeof KITCHEN_BOARD_COLUMNS)[number] | null;

  @ApiProperty({
    type: [CookingJobItemResponseDto],
    description: 'The dishes to cook.',
  })
  items!: CookingJobItemResponseDto[];

  @ApiProperty({
    type: 'integer',
    example: 4,
    description: 'The sum of the item quantities.',
  })
  quantity!: number;

  @ApiProperty({
    type: 'integer',
    example: 16,
    description: 'The sum of the item servings.',
  })
  servings!: number;

  @ApiProperty({
    type: Date,
    example: '2026-12-24T13:00:00.000Z',
    description: 'When it is due (UTC).',
  })
  dueAt!: Date;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'بدون بهارات حارة',
    description: 'The customer’s note on the order; null for none.',
  })
  customerNotes!: string | null;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The store that sold the order (Jazlah).',
  })
  vendorName!: LocalizedTextResponseDto;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    nullable: true,
    description:
      'The occasion type of an occasion order (عقيقة…); null for other orders.',
  })
  occasionTypeName!: LocalizedTextResponseDto | null;

  @ApiProperty({
    type: CookingCourierResponseDto,
    nullable: true,
    description: 'Jazlah’s driver bringing the meat; null before it is sent.',
  })
  meatCourier!: CookingCourierResponseDto | null;

  @ApiProperty({
    type: CookingCourierResponseDto,
    nullable: true,
    description: 'The customer shipment’s driver, once assigned; null before.',
  })
  courier!: CookingCourierResponseDto | null;

  @ApiProperty({
    type: CookingJobTimestampsResponseDto,
    description: 'When each step happened.',
  })
  timestamps!: CookingJobTimestampsResponseDto;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: null,
    description:
      'Whole minutes from `dueAt` to `readyAt`, at least 0 (0: «في الموعد»); null until ready, and on cancelled jobs.',
  })
  lateMinutes!: number | null;
}
