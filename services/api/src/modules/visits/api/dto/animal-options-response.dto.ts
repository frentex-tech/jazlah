import { ApiProperty } from '@nestjs/swagger';
import { FULFILMENT_METHODS, PickupPointResponseDto } from '@modules/orders';
import { AnimalCuttingStyleResponseDto } from './animal-cutting-style-response.dto';
import { AnimalExclusionItemResponseDto } from './animal-exclusion-item-response.dto';
import { AnimalPackagingResponseDto } from './animal-packaging-response.dto';

/** The slaughter choices of an animal's product and size, with the cart's names (animals.md §4.3). */
export class AnimalOptionsResponseDto {
  @ApiProperty({
    type: [AnimalCuttingStyleResponseDto],
    description: 'The cutting styles offered.',
  })
  cuttingStyles!: AnimalCuttingStyleResponseDto[];

  @ApiProperty({
    type: [AnimalPackagingResponseDto],
    description: 'The packagings offered, with their prices.',
  })
  packagings!: AnimalPackagingResponseDto[];

  @ApiProperty({
    type: [AnimalExclusionItemResponseDto],
    description: 'The "without" items offered.',
  })
  exclusionItems!: AnimalExclusionItemResponseDto[];

  @ApiProperty({
    enum: FULFILMENT_METHODS,
    enumName: 'FulfilmentMethod',
    isArray: true,
    example: ['delivery', 'pickup'],
    description: 'How it can be received.',
  })
  fulfilmentMethods!: (typeof FULFILMENT_METHODS)[number][];

  @ApiProperty({
    type: PickupPointResponseDto,
    nullable: true,
    description:
      'The vendor’s pickup point in the cart’s shape, `hours` null until a day is chosen; null when pickup isn’t offered.',
  })
  pickupPoint!: PickupPointResponseDto | null;
}
