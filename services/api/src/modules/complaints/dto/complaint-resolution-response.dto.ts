import { ApiProperty } from '@nestjs/swagger';
import { COMPLAINT_OUTCOMES } from '../complaint-outcomes.constants';
import { REFUND_DESTINATIONS } from '@modules/orders';

/** How a complaint was closed. */
export class ComplaintResolutionResponseDto {
  @ApiProperty({
    enum: COMPLAINT_OUTCOMES,
    example: 'resolved',
    description: 'Resolved or rejected.',
  })
  outcome!: (typeof COMPLAINT_OUTCOMES)[number];

  @ApiProperty({
    type: 'integer',
    example: 5000,
    description: 'The refund given, in halalas; 0 for none.',
  })
  refundHalalas!: number;

  @ApiProperty({
    enum: REFUND_DESTINATIONS,
    nullable: true,
    example: 'wallet',
    description: 'Where the refund went; null with no refund.',
  })
  refundTo!: (typeof REFUND_DESTINATIONS)[number] | null;

  @ApiProperty({
    example: 'نعتذر منك، رجعنا لك المبلغ في المحفظة',
    description: 'The admin’s note to the customer.',
  })
  note!: string;
}
