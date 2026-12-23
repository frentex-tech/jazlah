import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** The kitchen a kitchen user works for. */
export class KitchenSummaryResponseDto {
  @ApiProperty({
    format: 'uuid',
    description: 'The kitchen (UUID); the same as `organisationId`.',
    example: 'a1b2c3d4-0000-4000-8000-000000000001',
  })
  id!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The kitchen name in Arabic and English.',
  })
  name!: LocalizedTextResponseDto;

  @ApiProperty({
    enum: ['active', 'paused'],
    enumName: 'KitchenStatus',
    description:
      '`paused`: the kitchen takes no new jobs, and keeps working on those it has.',
    example: 'active',
  })
  status!: 'active' | 'paused';
}
