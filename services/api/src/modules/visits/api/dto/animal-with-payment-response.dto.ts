import { ApiProperty } from '@nestjs/swagger';
import { PaymentResponseDto } from '@modules/payments';
import { ReservedAnimalResponseDto } from './reserved-animal-response.dto';

/** An animal and its deposit payment attempt: what paying the deposit answers. */
export class AnimalWithPaymentResponseDto {
  @ApiProperty({
    type: ReservedAnimalResponseDto,
    description: 'The animal, as the next GET answers it.',
  })
  animal!: ReservedAnimalResponseDto;

  @ApiProperty({
    type: PaymentResponseDto,
    nullable: true,
    description:
      'The payment attempt with its `nextAction`; null for a wallet deposit (no payment record; the animal is already `deposit_paid`).',
  })
  payment!: PaymentResponseDto | null;
}
