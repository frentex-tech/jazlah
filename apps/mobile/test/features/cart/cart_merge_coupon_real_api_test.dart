import 'dart:convert';

import 'package:dio/dio.dart' show RequestOptions;
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/storage/prefs.dart';
import 'package:jazlah/core/storage/token_storage.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/auth/data/auth_repository.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/cart/data/cart_repository.dart';
import 'package:jazlah/features/cart/domain/cart.dart';
import 'package:jazlah/features/cart/presentation/cart_providers.dart';
import 'package:jazlah/features/cart/presentation/cart_screen.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../helpers/fake_api.dart';
import '../../helpers/fakes.dart';
import '../../helpers/pump_screen.dart';

/// CRT-MOB-1 #64 on the real wiring (CRT-API-1 #61, CRT-API-3 #62): a failure-safe guest merge and the coupon
/// field, over a fake HTTP layer answering the contract's bodies.

const _serverCart = 'srv-1';

/// A guest with one device line who then signs in; [merge] answers `POST /v1/customer/cart/merge`.
Future<(ProviderContainer, FakeHttp)> _guestSignsIn(Object? Function(RequestOptions r) merge) async {
  SharedPreferences.setMockInitialValues({'guest': true, 'onboardingSeen': true, 'locale': 'ar'});
  final prefs = await Prefs.load();
  final tokens = MemoryTokens();
  final http = FakeHttp((r) {
    if (r.path == '/v1/public/products/p1') return productJson('p1');
    if (r.path == '/v1/public/products/p2') return productJson('p2', vendorId: 'v2');
    if (r.path == '/v1/public/settings/client') return clientSettingsJson();
    if (r.path == '/v1/customer/cart/merge') return merge(r);
    if (r.path == '/v1/customer/cart') return cartJson(lines: [cartLineJson(_serverCart)]);
    return null;
  });
  final c = ProviderContainer(
    overrides: [
      envProvider.overrideWithValue(const Env(Flavor.dev)),
      prefsProvider.overrideWithValue(prefs),
      tokenStorageProvider.overrideWithValue(tokens),
      authRepositoryProvider.overrideWithValue(MockAuthRepository(tokens)),
      apiOn(http),
    ],
  );
  addTearDown(c.dispose);
  c.read(sessionProvider);
  await Future<void>.delayed(Duration.zero);
  await c.read(cartProvider.notifier).add(const CartItemInput(productId: 'p1', sizeId: 'sz-1'));
  await tokens.write(const AuthTokens(accessToken: 'a', refreshToken: 'r'));
  await c.read(sessionProvider.notifier).signedIn();
  return (c, http);
}

HttpAnswer _paused() => apiError(
  409,
  'ORDERING_PAUSED',
  details: {'messageAr': 'متوقفين للجرد حتى الساعة 6', 'messageEn': 'Paused for a stock count until 6'},
  withMessage: false,
);

Map<String, Object?> _merged({bool replaced = false, int skipped = 0}) => {
  'cart': cartJson(lines: [cartLineJson('m1')]),
  'replacedPreviousCart': replaced,
  'skippedCount': skipped,
};

Future<void> _settle(WidgetTester t) async {
  for (var i = 0; i < 3; i++) {
    await t.pump(const Duration(milliseconds: 300));
  }
}

/// The cart screen, signed in, with two device lines whose merge failed once (held); later merges answer [merge].
Future<FakeHttp> _heldCartScreen(WidgetTester t, Object? Function() merge, {HttpAnswer? firstAnswer}) async {
  var first = true;
  final http = FakeHttp((r) {
    if (r.path == '/v1/customer/cart/merge') {
      if (!first) return merge();
      first = false;
      return firstAnswer ?? apiError(500, 'INTERNAL');
    }
    if (r.path.startsWith('/v1/public/products/')) return productJson('p1');
    return clientSettingsJson();
  });
  final tokens = MemoryTokens(const AuthTokens(accessToken: 'a', refreshToken: 'r'));
  const entry = CartEntry(
    id: 'd1',
    item: CartItemInput(productId: 'p1', sizeId: 'sz-1'),
    vendorId: 'v1',
    unitPriceSnapshot: 145000, // today's price: no issue blocks checkout
  );
  await t.pumpScreen(
    const CartScreen(),
    prefs: {
      'onboardingSeen': true,
      'locale': 'ar',
      LocalCartRepository.key: jsonEncode([entry.toJson()]),
      LocalCartRepository.mergeIdKey: 'merge-1',
    },
    overrides: [
      tokenStorageProvider.overrideWithValue(tokens),
      authRepositoryProvider.overrideWithValue(MockAuthRepository(tokens)),
      apiOn(http),
    ],
  );
  await t.pump(const Duration(seconds: 1));
  await t.pump(const Duration(seconds: 1));
  if (firstAnswer == null) expect(find.textContaining('لم ننقل بعد المنتجات'), findsOneWidget);
  return http;
}

void main() {
  group('merge', () {
    test(
      'a 500 keeps the device lines, shows the device cart and the notice; a rebuild sends no second POST',
      () async {
        final (c, http) = await _guestSignsIn((_) => apiError(500, 'INTERNAL'));
        final cart = await c.read(cartProvider.future);

        expect(cart.onDevice, isTrue); // not the account cart: a later merge could replace it
        expect([for (final l in cart.lines) l.item.productId], ['p1']);
        expect(http.to('/v1/customer/cart'), isEmpty);
        expect(c.read(cartMergeNoticeProvider)?.pending, isTrue);
        expect(c.read(localCartProvider).items, hasLength(1));

        c.invalidate(cartProvider);
        await c.read(cartProvider.future);
        expect(http.to('/v1/customer/cart/merge'), hasLength(1));
      },
    );

    test(
      'held: a product added meanwhile (another store, replace) joins the device cart and merges on the retry',
      () async {
        var fail = true;
        final (c, http) = await _guestSignsIn((r) {
          if (fail) return apiError(500, 'INTERNAL');
          final items = (jsonBody(r)['items'] as List).cast<Map<String, dynamic>>();
          return {
            'cart': cartJson(
              lines: [for (final (i, l) in items.indexed) cartLineJson('m$i', productId: l['productId'] as String)],
            ),
            'replacedPreviousCart': false,
            'skippedCount': 0,
          };
        });
        await c.read(cartProvider.future);
        final cart = c.read(cartProvider.notifier);
        const other = CartItemInput(productId: 'p2', sizeId: 'sz-1');
        await expectLater(cart.add(other), throwsA(isA<ApiError>()));
        await cart.add(other, replace: true); // «استبدال السلة؟» confirmed
        expect(http.to('/v1/customer/cart/items'), isEmpty); // nothing went to the account cart

        fail = false;
        await cart.retryMerge();
        final merged = await c.read(cartProvider.future);
        final posts = http.to('/v1/customer/cart/merge');
        expect(posts, hasLength(2));
        expect([for (final i in jsonBody(posts.last)['items'] as List) (i as Map)['productId']], ['p2']);
        expect([for (final l in merged.lines) l.item.productId], ['p2']);
        expect(merged.onDevice, isFalse);
        expect(c.read(localCartProvider).items, isEmpty);
      },
    );

    test('a retry waits for an add on its way: the merged cart is not overwritten by its answer', () async {
      var fail = true;
      final (c, http) = await _guestSignsIn((r) => fail ? apiError(500, 'INTERNAL') : _merged());
      await c.read(cartProvider.future);
      fail = false;
      final cart = c.read(cartProvider.notifier);
      final add = cart.add(const CartItemInput(productId: 'p1', sizeId: 'sz-1'));
      final retry = cart.retryMerge();
      await add;
      await retry;
      final shown = await c.read(cartProvider.future);
      expect([for (final l in shown.lines) l.id], ['m1']);
      expect((jsonBody(http.to('/v1/customer/cart/merge').last)['items'] as List).single, containsPair('quantity', 2));
    });

    test('a 501 shows the device cart, with no notice and no retry on rebuild', () async {
      final (c, http) = await _guestSignsIn((_) => notImplemented('CRT-API-1'));
      final cart = await c.read(cartProvider.future);

      expect(cart.onDevice, isTrue);
      expect(cart.lines, hasLength(1));
      expect(c.read(cartMergeNoticeProvider), isNull);

      c.invalidate(cartProvider);
      await c.read(cartProvider.future);
      expect(http.to('/v1/customer/cart/merge'), hasLength(1));
    });

    test('an explicit retry sends the same mergeId; success clears the device cart', () async {
      var fail = true;
      final (c, http) = await _guestSignsIn((_) => fail ? apiError(503, 'UNAVAILABLE') : _merged());
      await c.read(cartProvider.future);
      final mergeId = c.read(localCartProvider).mergeId;

      fail = false;
      await c.read(cartProvider.notifier).retryMerge();
      final cart = await c.read(cartProvider.future);

      final posts = http.to('/v1/customer/cart/merge');
      expect(posts, hasLength(2));
      expect([for (final p in posts) jsonBody(p)['mergeId']], [mergeId, mergeId]);
      expect([for (final l in cart.lines) l.id], ['m1']);
      expect(c.read(localCartProvider).items, isEmpty);
      expect(c.read(cartMergeNoticeProvider), isNull);
    });

    test('replacedPreviousCart and skippedCount come from the answer', () async {
      final (c, _) = await _guestSignsIn((_) => _merged(replaced: true, skipped: 2));
      await c.read(cartProvider.future);
      final notice = c.read(cartMergeNoticeProvider)!;
      expect(notice.replacedPreviousCart, isTrue);
      expect(notice.skipped, 2);
      expect(notice.pending, isFalse);
    });

    testWidgets('the cart shows the pending notice, and «إعادة المحاولة» merges again', (t) async {
      var fail = true;
      final http = FakeHttp((r) {
        if (r.path == '/v1/customer/cart/merge') return fail ? apiError(500, 'INTERNAL') : _merged();
        if (r.path == '/v1/customer/cart') return cartJson(lines: [cartLineJson(_serverCart)]);
        if (r.path.startsWith('/v1/public/products/')) return productJson('p1');
        return clientSettingsJson();
      });
      final tokens = MemoryTokens(const AuthTokens(accessToken: 'a', refreshToken: 'r'));
      const entry = CartEntry(
        id: 'd1',
        item: CartItemInput(productId: 'p1', sizeId: 'sz-1'),
        vendorId: 'v1',
        unitPriceSnapshot: 8900,
      );
      await t.pumpScreen(
        const CartScreen(),
        prefs: {
          'onboardingSeen': true,
          'locale': 'ar',
          LocalCartRepository.key: jsonEncode([entry.toJson()]),
          LocalCartRepository.mergeIdKey: 'merge-1',
        },
        overrides: [
          tokenStorageProvider.overrideWithValue(tokens),
          authRepositoryProvider.overrideWithValue(MockAuthRepository(tokens)),
          apiOn(http),
        ],
      );
      await t.pump(const Duration(seconds: 1));
      await t.pump(const Duration(seconds: 1));
      expect(http.to('/v1/customer/cart/merge'), hasLength(1));
      expect(find.textContaining('لم ننقل بعد المنتجات'), findsOneWidget);

      fail = false;
      await t.tap(find.text('إعادة المحاولة'));
      await t.pump(const Duration(seconds: 1));
      await t.pump(const Duration(seconds: 1));
      expect(find.textContaining('لم ننقل بعد المنتجات'), findsNothing);
      expect([for (final p in http.to('/v1/customer/cart/merge')) jsonBody(p)['mergeId']], ['merge-1', 'merge-1']);
    });

    testWidgets('«متابعة إلى الدفع» on a held cart: loading, the merge succeeds, checkout opens', (t) async {
      final http = await _heldCartScreen(t, _merged);
      await t.tap(find.text('متابعة إلى الدفع'));
      await t.pump();
      expect(t.widget<JButton>(find.widgetWithText(JButton, 'متابعة إلى الدفع')).loading, isTrue);
      await t.pump(const Duration(seconds: 1));
      await t.pump(const Duration(seconds: 1));
      expect(find.text('route:/checkout'), findsOneWidget);
      expect(http.to('/v1/customer/cart/merge'), hasLength(2));
    });

    testWidgets('«متابعة إلى الدفع» on a held cart: the merge fails again, a toast, the cart stays', (t) async {
      final http = await _heldCartScreen(t, () => apiError(503, 'UNAVAILABLE'));
      await t.tap(find.text('متابعة إلى الدفع'));
      await t.pump(const Duration(seconds: 1));
      await t.pump(const Duration(seconds: 1));
      expect(find.text('UNAVAILABLE'), findsOneWidget); // the error toast (the fake's message is its code)
      expect(find.text('route:/checkout'), findsNothing);
      expect(find.textContaining('لم ننقل بعد المنتجات'), findsOneWidget);
      expect(t.widget<JButton>(find.widgetWithText(JButton, 'متابعة إلى الدفع')).loading, isFalse);
      expect(http.to('/v1/customer/cart/merge'), hasLength(2));
      await t.pump(const Duration(seconds: 5)); // the toast leaves
    });

    test(
      'ORDERING_PAUSED: the device lines stay, the pause is held (no POST on rebuild), a retry sends the same mergeId',
      () async {
        final (c, http) = await _guestSignsIn((_) => _paused());
        final cart = await c.read(cartProvider.future);
        final mergeId = c.read(localCartProvider).mergeId;

        expect(cart.onDevice, isTrue);
        expect(c.read(localCartProvider).items, hasLength(1));
        expect(c.read(cartMergeHoldProvider), MergeHold.paused);
        final notice = c.read(cartMergeNoticeProvider)!;
        expect(notice.pending, isTrue);
        expect(ApiError.from(notice.error!).code, 'ORDERING_PAUSED');

        c.invalidate(cartProvider);
        await c.read(cartProvider.future);
        expect(http.to('/v1/customer/cart/merge'), hasLength(1));

        await c.read(cartProvider.notifier).retryMerge(); // still paused: held again, the same notice
        final posts = http.to('/v1/customer/cart/merge');
        expect([for (final p in posts) jsonBody(p)['mergeId']], [mergeId, mergeId]);
        expect(c.read(cartMergeHoldProvider), MergeHold.paused);
        expect(c.read(cartMergeNoticeProvider)?.pending, isTrue);
        expect(c.read(localCartProvider).items, hasLength(1));
      },
    );

    test('ordering resumes: the retry merges and the device cart is cleared', () async {
      var paused = true;
      final (c, http) = await _guestSignsIn((_) => paused ? _paused() : _merged());
      await c.read(cartProvider.future);
      paused = false;
      await c.read(cartProvider.notifier).retryMerge();
      final cart = await c.read(cartProvider.future);
      expect(cart.onDevice, isFalse);
      expect([for (final l in cart.lines) l.id], ['m1']);
      expect(c.read(localCartProvider).items, isEmpty);
      expect(c.read(cartMergeNoticeProvider), isNull);
      expect(http.to('/v1/customer/cart/merge'), hasLength(2));
    });

    testWidgets('ORDERING_PAUSED on screen: the notice is the admin message; checkout toasts it and stays', (t) async {
      final http = await _heldCartScreen(t, _paused, firstAnswer: _paused());
      const message = 'متوقفين للجرد حتى الساعة 6';
      expect(find.text(message), findsOneWidget);
      expect(find.textContaining('لم ننقل بعد المنتجات'), findsNothing);

      await t.tap(find.text('متابعة إلى الدفع'));
      await t.pump(const Duration(seconds: 1));
      await t.pump(const Duration(seconds: 1));
      expect(find.text(message), findsNWidgets(2)); // the notice and the toast
      expect(find.text('route:/checkout'), findsNothing);
      expect(http.to('/v1/customer/cart/merge'), hasLength(2));
      await t.pump(const Duration(seconds: 5));
    });
  });

  group('coupon', () {
    Future<FakeHttp> pumpCart(WidgetTester t, Object? Function(String code) apply) async {
      String? applied;
      var quantity = 3;
      final http = FakeHttp((r) {
        Map<String, Object?> cart() => cartJson(
          lines: [cartLineJson('l1', quantity: quantity, unitPrice: 5000)],
          coupon: applied,
          discount: applied == null ? 0 : 1500,
        );
        if (r.path == '/v1/customer/cart/coupon' && r.method == 'POST') {
          final code = jsonBody(r)['code'] as String;
          final answer = apply(code);
          if (answer == null) applied = code;
          return answer ?? cart();
        }
        if (r.path == '/v1/customer/cart/coupon' && r.method == 'DELETE') {
          applied = null;
          return cart();
        }
        if (r.path == '/v1/customer/cart/items/l1') {
          quantity = jsonBody(r)['quantity'] as int;
          applied = quantity * 5000 < 15000 ? null : applied; // under its minimum: the server drops it
          return cart();
        }
        if (r.path == '/v1/customer/cart') return cart();
        return null;
      });
      final tokens = MemoryTokens(const AuthTokens(accessToken: 'a', refreshToken: 'r'));
      await t.pumpScreen(
        const CartScreen(),
        overrides: [
          tokenStorageProvider.overrideWithValue(tokens),
          authRepositoryProvider.overrideWithValue(MockAuthRepository(tokens)),
          apiOn(http),
        ],
      );
      await t.pump(const Duration(seconds: 1));
      await t.pump(const Duration(seconds: 1));
      return http;
    }

    Future<void> apply(WidgetTester t, String code) async {
      await t.enterText(find.byType(TextField), code);
      await t.tap(find.text('تطبيق'));
      await _settle(t);
    }

    testWidgets('apply shows the server discount row; remove clears it', (t) async {
      final http = await pumpCart(t, (_) => null);
      await apply(t, 'JAZLA10');
      expect(find.text('الخصم (JAZLA10)'), findsOneWidget);
      expect(find.text('-15.00 ر.س'), findsOneWidget);

      await t.tap(find.text('إزالة'));
      await _settle(t);
      expect(find.text('الخصم (JAZLA10)'), findsNothing);
      expect(t.widget<TextField>(find.byType(TextField)).controller!.text, isEmpty);
      expect(http.requests.where((r) => r.method == 'DELETE'), hasLength(1));
    });

    testWidgets('the API message, when it comes, is the field error', (t) async {
      await pumpCart(t, (_) => apiError(422, CartError.couponExpired));
      await apply(t, 'X1');
      expect(find.text(CartError.couponExpired), findsOneWidget); // the fake's message is its code
    });

    for (final (code, text) in [
      (CartError.couponNotFound, 'رمز الخصم غير صحيح.'),
      (CartError.couponExpired, 'انتهت صلاحية رمز الخصم.'),
      (CartError.couponNotApplicable, 'هذا الرمز لا ينطبق على منتجات سلتك.'),
      (CartError.couponLimitReached, 'وصل هذا الرمز إلى حد الاستخدام.'),
      (CartError.couponMinOrder, 'قيمة سلتك أقل من الحد الأدنى لهذا الرمز.'),
    ]) {
      testWidgets('$code without a message shows the app text on the field', (t) async {
        await pumpCart(t, (_) => apiError(422, code, withMessage: false));
        await apply(t, 'X1');
        expect(find.text(text), findsOneWidget);
        expect(find.textContaining('الخصم ('), findsNothing);
      });
    }

    testWidgets('COUPON_MIN_ORDER names the minimum from details.minOrderHalalas', (t) async {
      await pumpCart(t, (_) => apiError(422, CartError.couponMinOrder, details: {'minOrderHalalas': 30000}));
      await apply(t, 'BIG50');
      expect(find.text('قيمة سلتك أقل من الحد الأدنى لهذا الرمز (300.00 ر.س).'), findsOneWidget);
    });

    testWidgets('a coupon the server drops after a change shows the banner once', (t) async {
      await pumpCart(t, (_) => null);
      await apply(t, 'JAZLA10');
      await t.tap(find.bySemanticsLabel('إنقاص الكمية')); // 100.00, under 150.00: the answer's coupon is null
      await _settle(t);
      const dropped = 'لم يعد الرمز JAZLA10 ينطبق على سلتك، فأُزيل الخصم.';
      expect(find.text(dropped), findsOneWidget);
      expect(find.text('الخصم (JAZLA10)'), findsNothing);

      await t.tap(find.bySemanticsLabel('إنقاص الكمية'));
      await _settle(t);
      expect(find.text(dropped), findsOneWidget);
    });

    testWidgets('a 501 on the coupon route reads «قريبًا» on the field', (t) async {
      await pumpCart(t, (_) => notImplemented('CRT-API-3'));
      await apply(t, 'JAZLA10');
      expect(find.text('قريبًا'), findsOneWidget);
    });
  });
}
