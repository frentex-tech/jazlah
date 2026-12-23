import { ApiProperty, OmitType } from '@nestjs/swagger';
import { OCCASION_ACTIONS } from '../../domain/occasion-actions.constants';
import type { OccasionAdminAction } from '../../domain/occasion-admin-action.type';
import { AdminOccasionCustomerResponseDto } from './admin-occasion-customer-response.dto';
import { AdminOccasionQuoteResponseDto } from './admin-occasion-quote-response.dto';
import { OccasionResponseDto } from './occasion-response.dto';

/**
 * An occasion request as admins see it (contract §5.2): every field of the customer
 * detail but `refundOnCancelHalalas` and `paymentMethods`, plus `customer`,
 * `quote.quotedBy` and the admin `allowedActions`.
 */
export class AdminOccasionResponseDto extends OmitType(OccasionResponseDto, [
  'quote',
  'paymentMethods',
  'refundOnCancelHalalas',
  'allowedActions',
] as const) {
  @ApiProperty({
    type: AdminOccasionCustomerResponseDto,
    description: 'Who made it.',
  })
  customer!: AdminOccasionCustomerResponseDto;

  @ApiProperty({
    type: AdminOccasionQuoteResponseDto,
    nullable: true,
    description: 'The quote; null while `needs_quote`.',
  })
  quote!: AdminOccasionQuoteResponseDto | null;

  @ApiProperty({
    enum: OCCASION_ACTIONS.admin,
    enumName: 'OccasionAdminAction',
    isArray: true,
    example: ['reject'],
    description: 'What an admin can do now.',
  })
  allowedActions!: OccasionAdminAction[];
}
