import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/orders/presentation/cancel_order_screen.dart';
import 'package:jazlah/features/orders/presentation/order_detail_screen.dart';
import 'package:jazlah/features/payment/domain/payment_method.dart';

import '../../helpers/order_fakes.dart';

late MockOrderRepository _orders;
const Set<Feature> _on = {Feature.cancellation};

void main() {
  group('order detail', () {
    testWidgets('no cancel button while the flag is off (build 4)', (t) async {
      _orders = await pumpOrderScreen(t, const OrderDetailScreen(id: 'o-1'));
      expect(find.text('إلغاء الطلب'), findsNothing);
      expect(find.text('تواصل مع الدعم'), findsNothing);
    });

    testWidgets('«إلغاء الطلب» before preparing opens the cancel flow', (t) async {
      _orders = await pumpOrderScreen(t, const OrderDetailScreen(id: 'o-1'), flags: _on);
      await t.tap(find.text('إلغاء الطلب'));
      await t.pumpAndSettle();
      expect(find.text('route:/orders/o-1/cancel'), findsOneWidget);
    });

    testWidgets('«تواصل مع الدعم» replaces it once preparing started', (t) async {
      _orders = await pumpOrderScreen(
        t,
        const OrderDetailScreen(id: 'o-1'),
        status: OrderStatus.preparing,
        flags: _on,
      );
      expect(find.text('إلغاء الطلب'), findsNothing);
      expect(find.text('تواصل مع الدعم'), findsOneWidget);
    });
  });

  testWidgets('reason, refund to the wallet, done: the order is cancelled and the wallet credited', (t) async {
    _orders = await pumpOrderScreen(t, const CancelOrderScreen(id: 'o-1'), flags: _on);
    final total = _orders.orders[0].total;
    final before = _orders.wallet.balance;
    expect(find.text('لماذا تريد إلغاء الطلب؟'), findsOneWidget);
    await t.tap(find.text('متابعة'));
    await t.pump();
    expect(find.text('كيف تريد استرداد المبلغ؟'), findsNothing, reason: 'no reason chosen yet');
    await t.tap(find.text('غيّرت رأيي'));
    await t.pump();
    await t.tap(find.text('متابعة'));
    await t.pumpAndSettle();
    expect(find.text('كيف تريد استرداد المبلغ؟'), findsOneWidget);
    expect(find.text('إلى محفظة جزلة'), findsOneWidget);
    expect(find.text('إلى وسيلة الدفع الأصلية'), findsOneWidget);
    expect(find.text('رسوم الإلغاء'), findsOneWidget);
    await t.tap(find.text('تأكيد الإلغاء'));
    await t.pumpAndSettle();
    expect(find.text('تم إلغاء الطلب'), findsOneWidget);
    expect(_orders.orders[0].status, OrderStatus.cancelled);
    expect(_orders.wallet.balance, before + total);
    await t.tap(find.text('العودة إلى الطلبات'));
    await t.pumpAndSettle();
    expect(find.text('route:/orders'), findsOneWidget);
  });

  testWidgets('back from the refund step returns to the reason', (t) async {
    _orders = await pumpOrderScreen(t, const CancelOrderScreen(id: 'o-1'), flags: _on);
    await t.tap(find.text('سبب آخر'));
    await t.pump();
    expect(find.text('اكتب السبب (اختياري)'), findsOneWidget);
    await t.tap(find.text('متابعة'));
    await t.pumpAndSettle();
    await t.tap(find.text('رجوع'));
    await t.pumpAndSettle();
    expect(find.text('لماذا تريد إلغاء الطلب؟'), findsOneWidget);
  });

  testWidgets('cash on delivery: nothing to refund and no destination to choose', (t) async {
    _orders = await pumpOrderScreen(
      t,
      const CancelOrderScreen(id: 'o-1'),
      method: PaymentMethodCode.cod,
      flags: _on,
    );
    await t.tap(find.text('غيّرت رأيي'));
    await t.pump();
    await t.tap(find.text('متابعة'));
    await t.pumpAndSettle();
    expect(find.text('لم تدفع شيئًا بعد، فلا يوجد مبلغ للاسترداد.'), findsOneWidget);
    expect(find.text('إلى محفظة جزلة'), findsNothing);
  });

  testWidgets('preparing started meanwhile: the not-allowed state', (t) async {
    _orders = await pumpOrderScreen(t, const CancelOrderScreen(id: 'o-1'), flags: _on);
    await t.tap(find.text('غيّرت رأيي'));
    await t.pump();
    await t.tap(find.text('متابعة'));
    await t.pumpAndSettle();
    _orders.orders[0] = _orders.orders[0].copyWith(status: OrderStatus.preparing);
    await t.tap(find.text('تأكيد الإلغاء'));
    await t.pumpAndSettle();
    expect(find.text('لا يمكن إلغاء الطلب الآن'), findsOneWidget);
    expect(_orders.orders[0].status, OrderStatus.preparing);
  });
}
