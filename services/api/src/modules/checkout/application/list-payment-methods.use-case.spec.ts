import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { Money } from '@common/money/money';
import { FakeCheckoutCartSource } from '../domain/fakes/fake-checkout-cart-source.fake';
import { FakeCheckoutSettings } from '../domain/fakes/fake-checkout-settings.fake';
import { ListPaymentMethodsUseCase } from './list-payment-methods.use-case';

function setUp(balance: Money | null = null, provider?: 'fake') {
  const carts = new FakeCheckoutCartSource();
  const settings = new FakeCheckoutSettings();
  carts.cart = {
    vendorId: 'v1',
    lineFulfilments: ['both'],
    cookedDishes: [],
    deliveryAddressId: null,
    orderTypes: ['ready_meat'],
    lines: [],
    total: Money.of(20_000),
  };
  return {
    carts,
    settings,
    useCase: new ListPaymentMethodsUseCase(
      carts,
      settings,
      { activeProvider: provider },
      { execute: () => Promise.reject(new AppError(ErrorCode.NOT_FOUND)) },
      { execute: () => Promise.resolve(null) },
      { balanceOf: () => Promise.resolve(balance) },
    ),
  };
}

const COD = [{ method: 'cod', isAvailable: true, reason: null }];

describe('ListPaymentMethodsUseCase', () => {
  it('lists the wallet with its balance while it is on, unavailable below the total', async () => {
    const short = await setUp(Money.of(19_999)).useCase.execute('user-1');
    const enough = await setUp(Money.of(20_000)).useCase.execute('user-1');

    expect(short.items).toEqual([
      ...COD,
      { method: 'wallet', isAvailable: false, reason: 'INSUFFICIENT_BALANCE' },
    ]);
    expect(short.walletBalance.halalas).toBe(19_999);
    expect(enough.items).toEqual([
      ...COD,
      { method: 'wallet', isAvailable: true, reason: null },
    ]);
  });

  it('lists cash on delivery with the total and a wallet balance of 0 while the wallet is off', async () => {
    const { useCase } = setUp();

    const list = await useCase.execute('user-1');

    expect(list.items).toEqual(COD);
    expect(list.total.halalas).toBe(20_000);
    expect(list.walletBalance.halalas).toBe(0);
  });

  it('keeps cash on delivery at exactly its cap, and leaves it out one halala over', async () => {
    const { settings, useCase } = setUp();
    settings.codRules = { ...settings.codRules, maxOrder: Money.of(20_000) };
    expect((await useCase.execute('user-1')).items).toEqual(COD);

    settings.codRules = { ...settings.codRules, maxOrder: Money.of(19_999) };
    expect((await useCase.execute('user-1')).items).toEqual([]);
  });

  it('leaves cash on delivery out when it is off', async () => {
    const { settings, useCase } = setUp();
    settings.codRules = { ...settings.codRules, enabled: false };

    expect((await useCase.execute('user-1')).items).toEqual([]);
  });

  it('leaves cash on delivery out when a kind of order of the cart does not allow it', async () => {
    const { carts, useCase } = setUp();
    carts.cart = { ...carts.cart, orderTypes: ['ready_meat', 'adha'] };

    expect((await useCase.execute('user-1')).items).toEqual([]);
  });

  it('never lists cash on delivery for an Adha cart, even when the settings would allow it (#131)', async () => {
    const { carts, settings, useCase } = setUp();
    carts.cart = { ...carts.cart, orderTypes: ['adha'] };
    settings.codRules = {
      ...settings.codRules,
      allowedOrderTypes: ['ready_meat', 'adha'],
    };

    expect((await useCase.execute('user-1')).items).toEqual([]);
  });

  it('answers an empty cart with the online methods, the wallet against 0 and no cash (#1060)', async () => {
    const { carts, useCase } = setUp(Money.of(500), 'fake');
    carts.cart = {
      ...carts.cart,
      vendorId: null,
      lineFulfilments: [],
      total: Money.of(0),
    };

    const result = await useCase.execute('user-1');

    expect(result.items).toEqual([
      { method: 'mada', isAvailable: true, reason: null },
      { method: 'card', isAvailable: true, reason: null },
      { method: 'wallet', isAvailable: true, reason: null },
    ]);
    expect(result.walletBalance.halalas).toBe(500);
    expect(result.total.halalas).toBe(0);
  });
});
