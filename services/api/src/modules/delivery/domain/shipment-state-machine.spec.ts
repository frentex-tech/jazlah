import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { SHIPMENT_STATUSES } from './shipment-statuses.constants';
import { assertShipmentTransition } from './shipment-state-machine';

describe('assertShipmentTransition', () => {
  const vendorMoves = new Set([
    'created:assigned',
    'created:cancelled',
    'assigned:picked_up',
    'assigned:cancelled',
    'picked_up:in_transit',
    'in_transit:delivered',
    'in_transit:failed',
  ]);
  const adminMoves = new Set([
    'failed:in_transit',
    'failed:returned',
    'failed:cancelled',
  ]);

  for (const admin of [false, true]) {
    for (const from of SHIPMENT_STATUSES) {
      for (const to of SHIPMENT_STATUSES) {
        it(`${admin ? 'admin' : 'vendor'} ${from} → ${to}`, () => {
          const allowed =
            from === to ||
            vendorMoves.has(`${from}:${to}`) ||
            (admin && adminMoves.has(`${from}:${to}`));
          if (allowed) {
            expect(() =>
              assertShipmentTransition(from, to, admin),
            ).not.toThrow();
          } else {
            expect(() => assertShipmentTransition(from, to, admin)).toThrow(
              new AppError(ErrorCode.CONFLICT),
            );
          }
        });
      }
    }
  }
});
