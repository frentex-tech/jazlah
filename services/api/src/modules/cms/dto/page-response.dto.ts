import { ApiProperty } from '@nestjs/swagger';
import { PAGE_SLUGS } from '../page-slugs.constants';

/** A static page. */
export class PageResponseDto {
  @ApiProperty({
    enum: PAGE_SLUGS,
    example: 'terms',
    description: 'Which page.',
  })
  slug!: (typeof PAGE_SLUGS)[number];

  @ApiProperty({
    example: '# الشروط والأحكام\n\nباستخدامك تطبيق جزلة…',
    description: 'Arabic markdown.',
  })
  contentAr!: string;

  @ApiProperty({
    example: '# Terms of use\n\nBy using the Jazlah app…',
    description: 'English markdown.',
  })
  contentEn!: string;

  @ApiProperty({
    type: 'integer',
    example: 3,
    description:
      'Counts the saves, from 1: a new version means the text changed.',
  })
  version!: number;

  @ApiProperty({
    example: '2026-12-19T13:00:00.000Z',
    description: 'When it was last saved.',
  })
  updatedAt!: Date;
}
