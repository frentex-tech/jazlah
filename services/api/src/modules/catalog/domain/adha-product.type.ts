import type { NamedReference } from './named-reference.type';

/** An Eid al-Adha product as the season's reads need it (ADH-API-1 #131): its vendor, meat type and cuts. */
export type AdhaProduct = Readonly<{
  id: string;
  vendorId: string;
  /** Published, of an active vendor, in an active category: what the public product page shows. */
  isVisible: boolean;
  /** Null when the product names no meat type. */
  meatType: NamedReference | null;
  /** The cutting styles it offers, oldest offer first. */
  cuts: readonly NamedReference[];
}>;
