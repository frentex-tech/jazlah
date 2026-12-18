import { ApiProperty } from '@nestjs/swagger';
import { CHARITY_ANIMALS } from '../../domain/charity-animals.constants';

/** Sahm Al-Khair rules the admin sets (FR-ADM-13): the next batch that opens by itself and the per-contribution limit. */
export class CharitySettingsResponseDto {
  @ApiProperty({
    example: true,
    description:
      'Whether a new sacrifice opens by itself when the open one fills.',
  })
  autoOpenNext!: boolean;

  @ApiProperty({
    enum: CHARITY_ANIMALS,
    enumName: 'CharityAnimal',
    example: 'camel',
    description: 'The animal of the next batch.',
  })
  nextAnimal!: (typeof CHARITY_ANIMALS)[number];

  @ApiProperty({
    type: 'integer',
    example: 7,
    description: 'Shares of the next batch.',
  })
  nextTotalShares!: number;

  @ApiProperty({
    type: 'integer',
    example: 120_000,
    description: 'Price per share of the next batch, in halalas.',
  })
  nextPriceHalalasPerShare!: number;

  @ApiProperty({
    type: 'integer',
    example: 7,
    description: 'The most shares one contribution may buy.',
  })
  maxSharesPerContribution!: number;
}
