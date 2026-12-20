/** A `ratings` row as the ratings services read it. */
export type RatingRow = Readonly<{
  id: string;
  orderId: string;
  userId: string;
  vendorId: string;
  orderNumber: string;
  authorName: string;
  orderStars: number;
  vendorStars: number;
  deliveryStars: number | null;
  comment: string | null;
  isHidden: boolean;
  hiddenReason: string | null;
  hiddenAt: Date | null;
  createdAt: Date;
}>;
