import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** A dish as admins read it (KIT-API-1, contract §5.1). */
export class DishResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '6d1f2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
    description: 'The dish id (UUID).',
  })
  id!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The dish name in Arabic and English.',
  })
  name!: LocalizedTextResponseDto;

  @ApiProperty({ example: 4, description: 'How many people one unit serves.' })
  servesPeople!: number;

  @ApiProperty({
    example: 9000,
    description: 'What one unit costs JAZLA, in halalas; for reports only.',
  })
  costHalalas!: number;

  @ApiProperty({
    example: true,
    description:
      'Whether it is offered (as a cook option, and its cooked products).',
  })
  isActive!: boolean;

  @ApiProperty({
    example: 3,
    description: 'How many kitchens (active or paused) cook it.',
  })
  kitchensCount!: number;

  @ApiProperty({
    description: 'When the dish was added, UTC ISO 8601.',
    example: '2026-12-23T08:00:00.000Z',
  })
  createdAt!: Date;
}
