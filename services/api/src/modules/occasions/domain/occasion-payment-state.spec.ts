import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { occasionPaymentState } from './occasion-payment-state';

describe('occasionPaymentState', () => {
  it('gives nothing paid, refunded, due or overdue while there is no order', () => {
    const state = occasionPaymentState({ orderId: null });

    expect({ ...state, partRefunded: state.partRefunded.halalas }).toEqual({
      partRefunded: 0,
      partMethod: null,
      partPaidAt: null,
      partOpensAt: null,
      balanceOpensAt: null,
      balanceDueAt: null,
      balanceMethod: null,
      refunds: [],
      orderNumber: null,
      balanceOverdue: false,
    });
  });

  it('refuses a request with an order: its payments are #122', () => {
    let thrown: unknown = null;
    try {
      occasionPaymentState({ orderId: 'o1' });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(AppError);
    expect(thrown).toMatchObject({ code: ErrorCode.INTERNAL_ERROR });
  });
});
