/** A `cms_popups` row as the cms services read it. */
export type PopupRow = Readonly<{
  id: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  imageId: string | null;
  linkKind: string | null;
  linkId: string | null;
  linkUrl: string | null;
  frequency: string;
  audience: string;
  startsAt: Date | null;
  endsAt: Date | null;
  isActive: boolean;
  createdAt: Date;
}>;
