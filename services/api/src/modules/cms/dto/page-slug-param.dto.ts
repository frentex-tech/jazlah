import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';
import { PAGE_SLUGS } from '../page-slugs.constants';

/** The `:slug` path parameter of a static page. */
export class PageSlugParamDto {
  @ApiProperty({
    enum: PAGE_SLUGS,
    example: 'terms',
    description: 'Which page.',
  })
  @IsIn(PAGE_SLUGS)
  slug!: (typeof PAGE_SLUGS)[number];
}
