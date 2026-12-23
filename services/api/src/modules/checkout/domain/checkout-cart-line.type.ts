/** One cart line as checkout's scheduling reads it (#131). */
export type CheckoutCartLine = Readonly<{
  id: string;
  orderType: 'ready_meat' | 'carcass' | 'cooked' | 'occasion' | 'adha';
  cuttingStyleId: string | null;
  cookDishId: string | null;
  quantity: number;
}>;
