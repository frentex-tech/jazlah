import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, IsUUID, Length } from 'class-validator';
import { trimText } from '@common/dto/trim-text';
import { ListProductsQueryDto } from './list-products-query.dto';

const UUID_EXAMPLE = '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b';

/**
 * The admins' product list: a page, optionally of one status (`pending_review`: the
 * review queue), one vendor and one category, and matching a text (as the public search:
 * ListPublicProductsQueryDto).
 */
export class AdminListProductsQueryDto extends ListProductsQueryDto {
  @ApiPropertyOptional({
    format: 'uuid',
    example: UUID_EXAMPLE,
    description:
      'Only the products of this vendor (its id, a UUID; JAZLA’s own products are those of the platform vendor). Left out: every vendor.',
  })
  @IsOptional()
  @IsUUID()
  vendorId?: string;

  @ApiPropertyOptional({
    format: 'uuid',
    example: UUID_EXAMPLE,
    description:
      'Only products of this category (its id, a UUID, from GET /v1/admin/lists/categories), active or not. Left out: every category.',
  })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({
    minLength: 2,
    maxLength: 100,
    example: 'نعيمي',
    description:
      "Only products where every word of this text (split on spaces, in any order; words of one letter are ignored) appears anywhere in the product's name, or at the start of a word of its store's name, in Arabic or English; surrounding spaces are removed, then 2 to 100 characters. Matching is the public search's (GET /v1/public/products). Combined with every other filter and the paging. No match: an empty page. Left out: no text search.",
  })
  @IsOptional()
  @Transform(trimText)
  @IsString()
  @Length(2, 100)
  q?: string;
}
