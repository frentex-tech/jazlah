import { ApiProperty } from '@nestjs/swagger';
import { AdminCustomerSummaryResponseDto } from './admin-customer-summary-response.dto';

/** A customer as admins see them. */
export class AdminCustomerResponseDto extends AdminCustomerSummaryResponseDto {
  @ApiProperty({
    type: String,
    nullable: true,
    example: 'customer@example.com',
    description: 'Their email; null if not set.',
  })
  email!: string | null;

  @ApiProperty({
    type: 'integer',
    example: 5000,
    description: 'Their wallet balance, in halalas.',
  })
  walletBalanceHalalas!: number;

  @ApiProperty({
    example: true,
    description: 'Whether they accept marketing messages.',
  })
  marketingConsent!: boolean;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'إساءة استخدام',
    description: 'Why they were blocked; null when active.',
  })
  blockedReason!: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: '2026-12-18T09:00:00.000Z',
    description: 'When (UTC); null when active.',
  })
  blockedAt!: Date | null;
}
