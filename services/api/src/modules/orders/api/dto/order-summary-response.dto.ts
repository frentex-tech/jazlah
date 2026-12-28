import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { PAYMENT_METHOD_NAMES } from '@modules/payments';
import { FULFILMENT_METHODS } from '../../domain/fulfilment-methods.constants';
import { ORDER_STATUSES } from '../../domain/order-statuses.constants';
import { ORDER_SOURCES } from '../../domain/order-sources.constants';
import type { OrderSource } from '../../domain/order-source.type';
import { ORDER_TYPES } from '../../domain/order-types.constants';
import { OrderCustomerResponseDto } from './order-customer-response.dto';
import { OrderVendorResponseDto } from './order-vendor-response.dto';

/** An order as a list row, the same for every app. */
export class OrderSummaryResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description: 'The order (UUID).',
  })
  id!: string;

  @ApiProperty({
    example: 'JZ-261122-0042',
    description:
      'The order number customers and staff quote: `JZ-` + the Riyadh date `YYMMDD` + `-` + a 4-digit sequence of that day.',
  })
  number!: string;

  @ApiProperty({
    enum: ORDER_STATUSES,
    enumName: 'OrderStatus',
    example: 'confirmed',
    description: 'Where the order is.',
  })
  status!: (typeof ORDER_STATUSES)[number];

  @ApiProperty({
    enum: ORDER_TYPES,
    enumName: 'OrderType',
    example: 'carcass',
    description:
      'The kind of order, from its lines; `mixed` for several kinds.',
  })
  orderType!: (typeof ORDER_TYPES)[number];

  @ApiProperty({
    enum: FULFILMENT_METHODS,
    enumName: 'FulfilmentMethod',
    example: 'delivery',
    description: 'Delivered or picked up.',
  })
  fulfilment!: (typeof FULFILMENT_METHODS)[number];

  @ApiProperty({
    example: '2026-11-24',
    description: 'The delivery or pickup day, Riyadh calendar `yyyy-MM-dd`.',
  })
  fulfilmentDate!: string;

  @ApiProperty({
    type: OrderVendorResponseDto,
    description: 'The store that fulfils it.',
  })
  vendor!: OrderVendorResponseDto;

  @ApiProperty({
    type: OrderCustomerResponseDto,
    description: 'Who placed it.',
  })
  customer!: OrderCustomerResponseDto;

  @ApiProperty({
    enum: PAYMENT_METHOD_NAMES,
    enumName: 'PaymentMethod',
    example: 'mada',
    description: 'The method chosen (beside any wallet part).',
  })
  paymentMethod!: (typeof PAYMENT_METHOD_NAMES)[number];

  @ApiProperty({
    type: 'integer',
    example: 196_500,
    description: 'What the customer pays in all, in halalas, VAT included.',
  })
  totalHalalas!: number;

  @ApiPropertyOptional({
    type: 'integer',
    example: 4_900,
    description:
      "Admin orders list only (left out elsewhere): what can still be refunded of a cancelled or returned order, in halalas; 0 for any other. The «بانتظار الاسترداد» view (`refundPending=true`) lists those above 0. Refund by the detail's `refundableHalalas`, read live.",
  })
  refundPendingHalalas?: number;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    example: 'https://media.example.com/p/naimi.webp',
    description:
      'The picture of the row: the first line’s product image as ordered, else the store logo as it was when the order was placed, else null (show a placeholder). Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  imageUrl!: string | null;

  @ApiPropertyOptional({
    type: 'integer',
    example: 4,
    description:
      'How many lines the order has (lines, not the sum of their quantities); `itemCount` minus the length of `itemNames` is the "+N more". Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  itemCount!: number;

  @ApiPropertyOptional({
    type: [LocalizedTextResponseDto],
    description:
      'The product names of the first lines as ordered, in order, at most 3 (e.g. "نعيمي، حري +2"). Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  itemNames!: LocalizedTextResponseDto[];

  @ApiPropertyOptional({
    example: false,
    description:
      'Whether the order has a cooking job (at least one line with a cook dish, whatever the order type; KIT-API-1). The orders board shows the cooking badge from it. Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  hasCookingJob!: boolean;

  @ApiProperty({
    example: '2026-11-22T10:00:00.000Z',
    description: 'When it was placed (UTC).',
  })
  createdAt!: Date;

  @ApiPropertyOptional({
    enum: ORDER_SOURCES,
    enumName: 'OrderSource',
    example: 'cart',
    description:
      'Where the order came from (animals.md D2): `animal` for a reserved animal’s slaughter order, `occasion` for an occasion request’s order (also with a linked animal), otherwise `cart`. Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  source!: OrderSource;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    example: null,
    description:
      'The reserved animal the order slaughters (GET …/animals/{id}); null for every other order. Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  reservedAnimalId!: string | null;

  @ApiPropertyOptional({
    example: 0,
    description:
      'The reserved animal’s deposit, already paid and subtracted from the total, halalas; 0 for every other order. Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  depositHalalas!: number;

  @ApiPropertyOptional({
    example: 0,
    description:
      'The farm-visit fee credited to the reserved animal, subtracted from the total, halalas; 0 for every other order. Always sent by the API; optional in the schema only so clients built before it still compile.',
  })
  visitFeeCreditHalalas!: number;
}
