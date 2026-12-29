import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

/** The occasion request an animal is linked to (animals.md §4.4). */
export class LinkAnimalOccasionDto {
  @ApiProperty({
    format: 'uuid',
    example: '6e5d4c3b-2a1f-4e0d-9c8b-7a6f5e4d3c2b',
    description:
      'The customer’s own occasion request (UUID), still `needs_quote` and with no other animal.',
  })
  @IsUUID()
  occasionRequestId!: string;
}
