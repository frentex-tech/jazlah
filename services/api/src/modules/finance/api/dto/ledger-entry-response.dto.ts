import { ApiProperty } from '@nestjs/swagger';
import { LEDGER_ENTRY_KINDS } from '../../domain/ledger-entry-kinds.constants';

/** One entry of a store's ledger with Jazlah. Halalas, signed: plus is owed to the store. */
export class LedgerEntryResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '1f2e3d4c-0000-4000-8000-000000000001',
    description: 'The entry.',
  })
  id!: string;

  @ApiProperty({
    enum: LEDGER_ENTRY_KINDS,
    example: 'sale',
    description:
      '`sale`: a delivered or collected order, or a visit earning (a visit fee, a lapsed fee credit or a forfeited animal deposit; no order); `refund`: a refund after delivery; `payout`: a transfer to the store; `adjustment`: an admin correction.',
  })
  kind!: (typeof LEDGER_ENTRY_KINDS)[number];

  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description: 'The order of a sale or a refund; null otherwise.',
  })
  orderId!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'JZ-261211-0042',
    description: 'That order’s number; null without an order.',
  })
  orderNumber!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'P-0318',
    description:
      'What else it refers to: the payout number of a payout, the reason of a refund (a complaint `C-2031`, or a cancel note), the booking `VS-1001` or animal `AN-000123` of a visit earning; null for an order sale.',
  })
  reference!: string | null;

  @ApiProperty({
    type: 'integer',
    example: 64000,
    description:
      'The sales it records, net of VAT: positive for a sale, negative for a refund, 0 for a payout.',
  })
  salesHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: -7680,
    description:
      'Jazlah’s commission it records: negative for a sale (taken), positive for a refund (given back), 0 for a payout.',
  })
  commissionHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 56320,
    description:
      'What it changes in the balance: sales plus commission for a sale or refund, minus the amount for a payout.',
  })
  netHalalas!: number;

  @ApiProperty({
    type: 'integer',
    example: 486000,
    description: 'The store’s balance right after it.',
  })
  balanceAfterHalalas!: number;

  @ApiProperty({
    example: false,
    description:
      'True once a paid payout covers it (badge «مكتمل»); false while it waits for the next payout («قيد التسوية»).',
  })
  settled!: boolean;

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-11T09:00:00.000Z',
    description: 'When it was recorded (UTC).',
  })
  createdAt!: Date;
}
