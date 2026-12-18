import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsInt, Max, Min } from 'class-validator';
import { CHARITY_ANIMALS } from '../../domain/charity-animals.constants';

/** Open a new charity sacrifice (a batch) by hand. */
export class CreateCharitySacrificeDto {
  @ApiProperty({
    enum: CHARITY_ANIMALS,
    enumName: 'CharityAnimal',
    example: 'camel',
    description: 'The animal.',
  })
  @IsIn(CHARITY_ANIMALS)
  animal!: (typeof CHARITY_ANIMALS)[number];

  @ApiProperty({
    type: 'integer',
    minimum: 1,
    maximum: 100,
    example: 7,
    description: 'How many shares, 1 to 100.',
  })
  @IsInt()
  @Min(1)
  @Max(100)
  totalShares!: number;

  @ApiProperty({
    type: 'integer',
    minimum: 100,
    maximum: 10_000_000,
    example: 120_000,
    description:
      'The price of one share in halalas, VAT included, 100 to 10000000.',
  })
  @IsInt()
  @Min(100)
  @Max(10_000_000)
  priceHalalasPerShare!: number;
}
