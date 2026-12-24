import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { ORDER_TYPES } from '@modules/orders';
import {
  COOKING_ASSIGNED_BY,
  COOKING_JOB_STATUSES,
} from '../../domain/cooking-job-lookups.constants';
import { CookingCourierResponseDto } from './cooking-courier-response.dto';
import { CookingJobItemResponseDto } from './cooking-job-item-response.dto';
import { CookingJobTimestampsResponseDto } from './cooking-job-timestamps-response.dto';
import { CookingNamedRefResponseDto } from './cooking-named-ref-response.dto';

/** A cooking job as admins (and the order detail of admins and the store) read it (contract kitchens.md §5.7). */
export class AdminCookingJobResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '3c4d5e6f-0000-4000-8000-000000000001',
    description: 'The cooking job (UUID).',
  })
  id!: string;

  @ApiProperty({
    format: 'uuid',
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description: 'Its order (UUID); one job per order.',
  })
  orderId!: string;

  @ApiProperty({
    example: 'JZ-261224-0042',
    description:
      'The order number (`JZ-yymmdd-nnnn`), the one number on admin and kitchen screens.',
  })
  orderNumber!: string;

  @ApiProperty({
    enum: ORDER_TYPES,
    enumName: 'OrderType',
    example: 'cooked',
    description:
      'The order’s kind, as the order answers it (`adha` for an Eid al-Adha order).',
  })
  orderType!: (typeof ORDER_TYPES)[number];

  @ApiProperty({
    enum: COOKING_JOB_STATUSES,
    enumName: 'CookingJobStatus',
    example: 'meat_preparing',
    description:
      'Where the job is (§3). Labels: بانتظار الإسناد، مُسند للمطبخ، اللحم قيد التجهيز، اللحم في الطريق للمطبخ، استلم المطبخ اللحم، قيد الطبخ، جاهز · طلب المندوب، تم الاستلام، ملغاة.',
  })
  status!: (typeof COOKING_JOB_STATUSES)[number];

  @ApiProperty({
    type: [CookingJobItemResponseDto],
    description: 'The cooked lines, in the order’s line order.',
  })
  items!: CookingJobItemResponseDto[];

  @ApiProperty({
    type: 'integer',
    example: 4,
    description:
      'The sum of the item quantities: what the job takes of a kitchen’s daily capacity.',
  })
  quantity!: number;

  @ApiProperty({
    type: 'integer',
    example: 16,
    description: 'The sum of the item servings.',
  })
  servings!: number;

  @ApiProperty({
    type: CookingNamedRefResponseDto,
    nullable: true,
    description: 'The kitchen that cooks it; null while unassigned.',
  })
  kitchen!: CookingNamedRefResponseDto | null;

  @ApiProperty({
    type: CookingNamedRefResponseDto,
    nullable: true,
    description:
      'The coverage zone of the delivery address; null when it is outside every zone.',
  })
  zone!: CookingNamedRefResponseDto | null;

  @ApiProperty({
    type: Date,
    example: '2026-12-24T13:00:00.000Z',
    description:
      'When it is due (UTC): the order’s fulfilment day at its window start, Riyadh time.',
  })
  dueAt!: Date;

  @ApiProperty({
    type: Date,
    example: '2026-12-24T06:00:00.000Z',
    description:
      'Assign a kitchen before this (UTC): `dueAt` less the operations setting `cookingAssignLeadMinutes`.',
  })
  assignBy!: Date;

  @ApiProperty({
    enum: COOKING_ASSIGNED_BY,
    enumName: 'CookingAssignedBy',
    nullable: true,
    example: 'auto',
    description:
      'Who gave it its kitchen: `auto` (on confirmation) or `admin`; null while unassigned.',
  })
  assignedBy!: (typeof COOKING_ASSIGNED_BY)[number] | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'بدون بهارات حارة',
    description: 'The customer’s note on the order; null for none.',
  })
  customerNotes!: string | null;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    nullable: true,
    description:
      'The occasion type of an occasion order (عقيقة…); null for other orders.',
  })
  occasionTypeName!: LocalizedTextResponseDto | null;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The store that sold the order (Jazlah).',
  })
  vendorName!: LocalizedTextResponseDto;

  @ApiProperty({
    type: CookingCourierResponseDto,
    nullable: true,
    description:
      'Jazlah’s driver who took the meat to the kitchen (meat-sent); null before.',
  })
  meatCourier!: CookingCourierResponseDto | null;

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
      'How late the kitchen was: whole minutes from `dueAt` to `readyAt`, at least 0 (0: «في الموعد»); null until ready, and on cancelled jobs.',
  })
  lateMinutes!: number | null;
}
