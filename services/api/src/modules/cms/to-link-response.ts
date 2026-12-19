import type { CmsLinkColumns } from './cms-link-columns.type';
import type { CmsLinkResponseDto } from './dto/cms-link-response.dto';

/** A stored link as the API sends it; null when it opens nothing. */
export function toLinkResponse(
  row: Readonly<{
    linkKind: string | null;
    linkId: string | null;
    linkUrl: string | null;
  }>,
): CmsLinkResponseDto | null {
  if (row.linkKind === null) {
    return null;
  }
  return {
    kind: row.linkKind as NonNullable<CmsLinkColumns['linkKind']>,
    id: row.linkId,
    url: row.linkUrl,
  };
}
