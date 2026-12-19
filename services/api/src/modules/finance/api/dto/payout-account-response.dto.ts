import { ApiProperty } from '@nestjs/swagger';

/** The bank account payouts go to, masked. */
export class PayoutAccountResponseDto {
  @ApiProperty({
    example: 'مؤسسة النخبة للحوم',
    description: 'The name on the account.',
  })
  accountName!: string;

  @ApiProperty({
    example: '7741',
    description: 'The IBAN’s last four digits; the IBAN is never sent.',
  })
  ibanLast4!: string;
}
