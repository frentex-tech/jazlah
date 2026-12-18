import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, Max, Min } from 'class-validator';
import { CHARITY_ANIMALS } from '../../domain/charity-animals.constants';

/** The whole set of Sahm Al-Khair rules; every field is required (a replace, not a patch). */
export class UpdateCharitySettingsDto {
  @ApiProperty({
    example: true,
    description: 'Open the next batch by itself when the open one fills.',
  })
  @IsBoolean()
  autoOpenNext!: boolean;

  @ApiProperty({
    enum: CHARITY_ANIMALS,
    enumName: 'CharityAnimal',
    example: 'camel',
    description: 'The animal of the next batch.',
  })
  @IsIn(CHARITY_ANIMALS)
  nextAnimal!: (typeof CHARITY_ANIMALS)[number];

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 100,
    example: 7,
    description: 'Shares of the next batch, 1 to 100.',
  })
  @IsInt()
  @Min(1)
  @Max(100)
  nextTotalShares!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 100,
    maximum: 10_000_000,
    example: 120_000,
    description:
      'Price per share of the next batch in halalas, 100 to 10000000.',
  })
  @IsInt()
  @Min(100)
  @Max(10_000_000)
  nextPriceHalalasPerShare!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 50,
    example: 7,
    description: 'The most shares per contribution, 1 to 50.',
  })
  @IsInt()
  @Min(1)
  @Max(50)
  maxSharesPerContribution!: number;
}
