import type { PageResponseDto } from './dto/page-response.dto';

/** A `cms_pages` row as the API sends it. */
export function toPageResponse(
  row: Readonly<{
    slug: string;
    contentAr: string;
    contentEn: string;
    version: number;
    updatedAt: Date;
  }>,
): PageResponseDto {
  return {
    slug: row.slug as PageResponseDto['slug'],
    contentAr: row.contentAr,
    contentEn: row.contentEn,
    version: row.version,
    updatedAt: row.updatedAt,
  };
}
