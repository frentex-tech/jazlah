import { ApiProperty } from '@nestjs/swagger';

/** The animal's photo, read through a short-lived signed link. */
export class ReservedAnimalPhotoResponseDto {
  @ApiProperty({
    format: 'uuid',
    example: 'c1d2e3f4-a5b6-4c7d-8e9f-0a1b2c3d4e5f',
    description: 'The media file (UUID).',
  })
  id!: string;

  @ApiProperty({
    example:
      'https://storage.jazla-sa.com/private/animal.webp?X-Amz-Expires=900',
    description:
      'A presigned GET that lives 15 minutes; read the animal again for a new one.',
  })
  url!: string;
}
