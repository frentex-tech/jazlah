import type { AdhaDemand } from './adha-demand.type';

/**
 * The Adha demand of a cart's lines (#131): the carcasses are the Adha lines'
 * quantities summed (one line's quantity is that many carcasses), each Adha line with
 * its cut and whether it has a cook option. Other lines are left out.
 */
export function adhaDemandOf(
  lines: readonly Readonly<{
    id: string;
    orderType: string;
    cuttingStyleId: string | null;
    cookDishId: string | null;
    quantity: number;
  }>[],
): AdhaDemand {
  const adha = lines.filter((line) => line.orderType === 'adha');
  return {
    carcasses: adha.reduce((sum, line) => sum + line.quantity, 0),
    lines: adha.map((line) => ({
      lineId: line.id,
      cuttingStyleId: line.cuttingStyleId,
      cooked: line.cookDishId !== null,
    })),
    rescheduling: false,
  };
}
