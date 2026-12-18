import { ApiProperty } from '@nestjs/swagger';
import { CharitySacrificeResponseDto } from './charity-sacrifice-response.dto';

/** One page of charity sacrifices, newest first. */
export class CharitySacrificePageResponseDto {
  @ApiProperty({
    type: [CharitySacrificeResponseDto],
    description: 'The sacrifices on this page.',
  })
  items!: CharitySacrificeResponseDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    example: 'eyJjIjoiMjAyNi0xMS0yMlQwOTowMDowMC4wMDBaIn0',
    description: 'Send as `cursor` for the next page; null on the last.',
  })
  nextCursor!: string | null;
}
