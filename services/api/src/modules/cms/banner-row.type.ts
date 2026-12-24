/** A `cms_banners` row as the cms services read it. */
export type BannerRow = Readonly<{
  id: string;
  imageArId: string;
  imageEnId: string;
  phoneImageArId: string | null;
  phoneImageEnId: string | null;
  linkKind: string | null;
  linkId: string | null;
  linkUrl: string | null;
  startsAt: Date | null;
  endsAt: Date | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: Date;
}>;
