import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { PAYOUT_STATUSES } from '../../domain/payout-statuses.constants';
import { PayoutActorResponseDto } from './payout-actor-response.dto';

/** One weekly payout to a store. */
export class PayoutResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '9a8b7c6d-0000-4000-8000-000000000004',
    description: 'The payout.',
  })
  id!: string;

  @ApiProperty({ example: 'P-0318', description: 'Its number, as shown.' })
  number!: string;

  @ApiProperty({
    format: 'uuid',
    example: '6b7c8d9e-0000-4000-8000-00000000000a',
    description: 'The store.',
  })
  vendorId!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The store’s name.',
  })
  vendorName!: LocalizedTextResponseDto;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '7519',
    description:
      'The last four digits of the IBAN it goes to; null when the store has none.',
  })
  ibanLast4!: string | null;

  @ApiProperty({
    type: 'integer',
    example: 486000,
    description: 'The amount in halalas.',
  })
  amountHalalas!: number;

  @ApiProperty({
    enum: PAYOUT_STATUSES,
    example: 'scheduled',
    description:
      '`scheduled`: to transfer; `paid`: transferred; `on_hold`: the store is suspended.',
  })
  status!: (typeof PAYOUT_STATUSES)[number];

  @ApiProperty({
    format: 'date',
    example: '2026-12-06',
    description: 'The first Riyadh day of the week it settles.',
  })
  periodStart!: string;

  @ApiProperty({
    format: 'date',
    example: '2026-12-12',
    description: 'The last Riyadh day of that week, included.',
  })
  periodEnd!: string;

  @ApiProperty({
    format: 'date',
    example: '2026-12-13',
    description: 'The Riyadh day it is due (the payout day).',
  })
  scheduledFor!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'TRX-20261213-0091',
    description: 'The bank transfer reference; null until paid.',
  })
  transferRef!: string | null;

  @ApiProperty({
    type: Date,
    nullable: true,
    example: '2026-12-13T09:30:00.000Z',
    description: 'When it was transferred (UTC); null until paid.',
  })
  paidAt!: Date | null;

  @ApiProperty({
    type: PayoutActorResponseDto,
    nullable: true,
    description: 'Who marked it paid; null until paid.',
  })
  paidBy!: PayoutActorResponseDto | null;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-13T00:05:00.000Z',
    description: 'When it was created (UTC).',
  })
  createdAt!: Date;
}
