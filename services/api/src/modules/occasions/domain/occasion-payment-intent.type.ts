/** The provider's hosted page for a payment (`OccasionPayments.openIntent`), and where it sends the customer back. */
export type OccasionPaymentIntent = Readonly<{
  providerRef: string | null;
  redirectUrl: string;
  returnUrl: string;
}>;
