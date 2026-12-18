import { ApiProperty } from '@nestjs/swagger';
import { CHARITY_ANIMALS } from '../../domain/charity-animals.constants';
import { CHARITY_SACRIFICE_STATUSES } from '../../domain/charity-sacrifice-statuses.constants';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';
import { CharityProofResponseDto } from './charity-proof-response.dto';

/** A charity sacrifice (a batch) and its shares. */
export class CharitySacrificeResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '4e5f6a7b-8c9d-4e0f-a1b2-c3d4e5f6a7b8',
    description: 'The sacrifice (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: 'integer',
    example: 12,
    description: 'Its batch number, counting up from 1; shown as «الدفعة ١٢».',
  })
  number!: number;

  @ApiProperty({
    enum: CHARITY_ANIMALS,
    enumName: 'CharityAnimal',
    example: 'camel',
    description: 'The animal.',
  })
  animal!: (typeof CHARITY_ANIMALS)[number];

  @ApiProperty({
    enum: CHARITY_SACRIFICE_STATUSES,
    enumName: 'CharitySacrificeStatus',
    example: 'open',
    description: 'Where it is.',
  })
  status!: (typeof CHARITY_SACRIFICE_STATUSES)[number];

  @ApiProperty({
    type: 'integer',
    example: 7,
    description: 'How many shares it is split into.',
  })
  totalShares!: number;

  @ApiProperty({
    type: 'integer',
    example: 3,
    description:
      'Shares still available to buy (FR-CHR-01). Shares held by a payment in progress are not available.',
  })
  remainingShares!: number;

  @ApiProperty({
    type: 'integer',
    example: 7,
    description:
      'The most shares one contribution may buy now (an admin setting); the app caps its picker at the smaller of this and `remainingShares`.',
  })
  maxSharesPerContribution!: number;

  @ApiProperty({
    type: 'integer',
    example: 120_000,
    description: 'The price of one share, in halalas, VAT included.',
  })
  priceHalalasPerShare!: number;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    example: null,
    description: 'When it was executed (UTC); null before.',
  })
  executedAt!: string | null;

  @ApiProperty({
    type: String,
    nullable: true,
    example: '2026-12-20',
    description:
      'The day of the slaughter, Riyadh calendar `yyyy-MM-dd`; null before execution or when the admin left it out.',
  })
  slaughteredAt!: string | null;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    nullable: true,
    description:
      'Where the meat was distributed; null before execution or when the admin left it out.',
  })
  distributionArea!: LocalizedTextResponseDto | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 12,
    description:
      'How many families received the meat; null before execution or when the admin left it out.',
  })
  familiesServed!: number | null;

  @ApiProperty({
    type: [CharityProofResponseDto],
    description:
      'The photos and videos of the execution (FR-CHR-02); empty before.',
  })
  proof!: CharityProofResponseDto[];

  @ApiProperty({
    format: 'date-time',
    example: '2026-12-18T09:00:00.000Z',
    description: 'When it was opened (UTC).',
  })
  createdAt!: string;
}
