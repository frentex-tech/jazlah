/** What the app does next with a payment: open the provider's page, then watch for the return URL. */
export type OccasionPaymentNextAction = Readonly<{
  type: 'redirect';
  redirectUrl: string;
  returnUrl: string;
}>;
