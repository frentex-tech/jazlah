// The money rules of the occasions contract (§4), for the mock only: the API computes them and the UI shows its answer.
// Plain TS, no imports, so the unit test runs it under plain node.

/** §4: VAT inside a gross amount, half up. */
export const vatOf = (gross: number) => Math.round((gross * 15) / 115);

/** §4.2 and §4.3: the quoted total, its VAT, and the deposit (half up) and balance (the rest). */
export function quoteTotals(lines: { quantity: number; cookExtraHalalas: number }[], q: { carcassUnitHalalas: number; servicesHalalas: number; deliveryHalalas: number }, depositPct: number) {
  const quoted = lines.reduce((n, l) => n + q.carcassUnitHalalas * l.quantity + l.cookExtraHalalas, 0) + q.servicesHalalas + q.deliveryHalalas;
  const deposit = Math.round((quoted * depositPct) / 100);
  return { quoted, vat: vatOf(quoted), deposit, balance: quoted - deposit };
}

