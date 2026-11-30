import { ApiProperty } from '@nestjs/swagger';
import { LocalizedTextResponseDto } from '@common/dto/localized-text-response.dto';

/** The store a story is about. */
export class StoryVendorResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: '3c2b1a0f-9e8d-4c7b-a6f5-e4d3c2b1a0f9',
    description: 'The store’s id.',
  })
  id!: string;

  @ApiProperty({
    type: LocalizedTextResponseDto,
    description: 'The store’s name.',
  })
  name!: LocalizedTextResponseDto;

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'https://cdn.example.com/vendor/logo/2026/11/3c2b.jpg',
    description: 'The store’s logo; null when it has none.',
  })
  logoUrl!: string | null;
}
