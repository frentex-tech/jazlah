import { Module } from '@nestjs/common';
import { CartModule } from '@modules/cart';
import { CouponsModule } from '@modules/coupons';
import { CustomersModule } from '@modules/customers';
import { LoyaltyModule } from '@modules/loyalty';
import { OrdersModule } from '@modules/orders';
import { PaymentsModule } from '@modules/payments';
import { SchedulingModule } from '@modules/scheduling';
import { SettingsModule } from '@modules/settings';
import { VendorsModule } from '@modules/vendors';
import { WalletModule } from '@modules/wallet';
import { CustomerCheckoutController } from './api/controllers/customer.controller';
import { ListCheckoutDaysUseCase } from './application/list-checkout-days.use-case';
import { ListPaymentMethodsUseCase } from './application/list-payment-methods.use-case';
import { PlaceOrderUseCase } from './application/place-order.use-case';
import { CheckoutPaymentResponseUseCase } from './application/checkout-payment-response.use-case';
import { CHECKOUT_COUPONS } from './domain/ports/checkout-coupons.port';
import { CHECKOUT_POINTS } from './domain/ports/checkout-points.port';
import { CHECKOUT_CART_SOURCE } from './domain/ports/checkout-cart-source.port';
import { CHECKOUT_SCHEDULING } from './domain/ports/checkout-scheduling.port';
import { CHECKOUT_SETTINGS } from './domain/ports/checkout-settings.port';
import { CHECKOUT_WALLET } from './domain/ports/checkout-wallet.port';
import { WalletModuleCheckoutWallet } from './infrastructure/wallet-module-checkout-wallet';
import { LoyaltyCheckoutPoints } from './infrastructure/loyalty-checkout-points';
import { RedeemCouponCheckoutCoupons } from './infrastructure/redeem-coupon-checkout-coupons';
import { GetCartCheckoutCartSource } from './infrastructure/get-cart-checkout-cart-source';
import { OperationsSettingsCheckoutSettings } from './infrastructure/operations-settings-checkout-settings';
import { SchedulingServiceCheckoutScheduling } from './infrastructure/scheduling-service-checkout-scheduling';

/**
 * Checkout: what joins the cart, scheduling, orders and payments. Live: the days the
 * cart can be fulfilled on (SCH-API-2) and the cart's payment methods (cash on
 * delivery, PAY-API-1's methods route) and placing an order, cash on delivery only
 * (ORD-API-1), with the cart's coupon (CRT-API-3). Paying an order (PAY-API-1,
 * `POST /v1/customer/orders/:id/payments`) is live; its webhook and return pages are the
 * orders module's.
 */
@Module({
  imports: [
    CartModule,
    CouponsModule,
    CustomersModule,
    LoyaltyModule,
    OrdersModule,
    PaymentsModule,
    SchedulingModule,
    SettingsModule,
    VendorsModule,
    WalletModule,
  ],
  controllers: [CustomerCheckoutController],
  providers: [
    ListCheckoutDaysUseCase,
    ListPaymentMethodsUseCase,
    PlaceOrderUseCase,
    CheckoutPaymentResponseUseCase,
    { provide: CHECKOUT_CART_SOURCE, useClass: GetCartCheckoutCartSource },
    {
      provide: CHECKOUT_SCHEDULING,
      useClass: SchedulingServiceCheckoutScheduling,
    },
    { provide: CHECKOUT_COUPONS, useClass: RedeemCouponCheckoutCoupons },
    { provide: CHECKOUT_POINTS, useClass: LoyaltyCheckoutPoints },
    {
      provide: CHECKOUT_SETTINGS,
      useClass: OperationsSettingsCheckoutSettings,
    },
    { provide: CHECKOUT_WALLET, useClass: WalletModuleCheckoutWallet },
  ],
  // For the reserved animals' schedule order (visits), paid and listed as place-order.
  exports: [CheckoutPaymentResponseUseCase, CHECKOUT_SETTINGS, CHECKOUT_WALLET],
})
export class CheckoutModule {}
