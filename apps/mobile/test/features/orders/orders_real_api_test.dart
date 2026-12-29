import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/storage/token_storage.dart';
import 'package:jazlah/features/auth/data/auth_repository.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/checkout/data/api_order_repository.dart';
import 'package:jazlah/features/cooking/domain/cooking.dart';
import 'package:jazlah/features/orders/presentation/order_detail_screen.dart';
import 'package:jazlah/features/orders/presentation/orders_providers.dart';
import 'package:jazlah/features/orders/presentation/orders_screen.dart';

import '../../helpers/fake_api.dart';
import '../../helpers/fakes.dart';
import '../../helpers/pump_screen.dart';

/// ORD-MOB-2 #85 on the real wiring: ApiOrderRepository over a fake HTTP layer (GET /v1/customer/orders,
/// GET /v1/customer/orders/{id}; OrderSummaryResponseDto and OrderResponseDto).

List<dynamic> _overrides(FakeHttp http) {
  final tokens = MemoryTokens(const AuthTokens(accessToken: 'a', refreshToken: 'r'));
  return [
    tokenStorageProvider.overrideWithValue(tokens),
    authRepositoryProvider.overrideWithValue(MockAuthRepository(tokens)),
    apiOn(http),
    // These tests exercise HTTP wiring; transport is tested separately.
    orderRealtimeProvider.overrideWithValue(null),
  ];
}

Future<void> _settle(WidgetTester t) async {
  for (var i = 0; i < 4; i++) {
    await t.pump(const Duration(milliseconds: 500));
  }
}

Map<String, Object?> _history(String at, String to, [String? from]) => {
  'from': from,
  'to': to,
  'actorType': 'vendor',
  'note': null,
  'at': at,
};

Map<String, Object?> _summary(
  String id, {
  String? number,
  String? imageUrl,
  List<String> names = const [],
  int? count,
}) {
  final o = orderJson(id, status: 'confirmed');
  return {
    for (final k in [
      'id',
      'number',
      'status',
      'orderType',
      'fulfilment',
      'fulfilmentDate',
      'vendor',
      'customer',
      'paymentMethod',
      'totalHalalas',
      'createdAt',
    ])
      k: o[k],
    'number': ?number,
    // #380: the first item's image (or the store logo), up to three names, the item count.
    'imageUrl': imageUrl,
    'itemCount': count ?? names.length,
    'itemNames': [for (final n in names) ar(n)],
  };
}

void main() {
  testWidgets('the list follows nextCursor: two pages, no duplicates, the last page not asked again', (t) async {
    final http = FakeHttp((r) {
      if (r.path != '/v1/customer/orders') return null;
      return r.queryParameters['cursor'] == 'c2'
          ? {
              'items': [_summary('o2', number: 'JZ-261110-0008')],
              'nextCursor': null,
            }
          : {
              'items': [_summary('o1')],
              'nextCursor': 'c2',
            };
    });
    await t.pumpScreen(const OrdersScreen(), overrides: _overrides(http));
    await _settle(t);
    expect(find.text('طلب JZ-261110-0007'), findsOneWidget);
    expect(find.text('طلب JZ-261110-0008'), findsOneWidget);
    expect([for (final r in http.to('/v1/customer/orders')) r.queryParameters['cursor']], [null, 'c2']);
  });

  testWidgets('a server that repeats its cursor does not page forever', (t) async {
    final http = FakeHttp((r) {
      if (r.path != '/v1/customer/orders') return null;
      return {
        'items': [_summary('o1')],
        'nextCursor': 'c2',
      };
    });
    await t.pumpScreen(const OrdersScreen(), overrides: _overrides(http));
    await _settle(t);
    expect([for (final r in http.to('/v1/customer/orders')) r.queryParameters['cursor']], [null, 'c2']);
  });

  testWidgets('a status changed on the dashboard reaches the open detail: the 30 s poll reads it from GET', (t) async {
    var status = 'confirmed';
    final http = FakeHttp(
      (r) => r.path == '/v1/customer/orders/o1'
          ? orderJson(
              'o1',
              status: status,
              paymentStatus: 'captured',
              paymentId: 'pay1',
              history: [
                _history('2026-11-10T06:12:00.000Z', 'confirmed', 'pending_payment'),
                if (status == 'preparing') _history('2026-11-10T07:00:00.000Z', 'preparing', 'confirmed'),
              ],
            )
          : null,
    );
    await t.pumpScreen(const OrderDetailScreen(id: 'o1'), overrides: _overrides(http));
    await _settle(t);
    expect(find.text('طلب JZ-261110-0007'), findsOneWidget);
    expect(find.text('مؤكد'), findsNWidgets(2)); // badge and current timeline step

    status = 'preparing'; // the vendor moved it (ORD-API-2)
    await t.pump(OrderDetailScreen.pollEvery);
    await _settle(t);
    expect(find.text('قيد التجهيز'), findsOneWidget);
    expect(find.textContaining('10:00 ص'), findsOneWidget); // the step's time, Riyadh, from the history
    expect(http.to('/v1/customer/orders/o1').length, greaterThanOrEqualTo(2));
  });

  testWidgets('the list reads the summaries (OrderSummaryResponseDto)', (t) async {
    final http = FakeHttp((r) {
      if (r.path == '/v1/customer/orders') {
        return {
          'items': [_summary('o1')],
          'nextCursor': null,
        };
      }
      return null;
    });
    await t.pumpScreen(const OrdersScreen(), overrides: _overrides(http));
    await _settle(t);
    expect(find.text('طلب JZ-261110-0007'), findsOneWidget);
    expect(find.text('مؤكد'), findsOneWidget);
    expect(find.text('123.00 ر.س'), findsOneWidget);
  });

  testWidgets('a card shows the summary picture and item names, the count of the rest', (t) async {
    final http = FakeHttp(
      (r) => r.path == '/v1/customer/orders'
          ? {
              'items': [
                _summary('o1', imageUrl: 'https://cdn.test/ribeye.jpg', names: ['ريب آي', 'كبدة', 'مفروم'], count: 5),
              ],
              'nextCursor': null,
            }
          : null,
    );
    await t.pumpScreen(const OrdersScreen(), overrides: _overrides(http));
    await _settle(t);
    expect(find.text('ريب آي، كبدة، مفروم و2 أخرى'), findsOneWidget);
    final image = t.widget<CatalogImage>(find.byType(CatalogImage).first);
    expect(image.url, 'https://cdn.test/ribeye.jpg');

    // The whole card opens the order, its empty corner too.
    final card = t.getRect(
      find.ancestor(of: find.text('طلب JZ-261110-0007'), matching: find.byType(GestureDetector)).first,
    );
    await t.tapAt(card.bottomLeft + const Offset(8, -8));
    await t.pumpAndSettle();
    expect(find.text('route:/orders/o1'), findsOneWidget);
  });

  testWidgets('a summary without picture or names (an older API): placeholder, no items line', (t) async {
    final http = FakeHttp(
      (r) => r.path == '/v1/customer/orders'
          ? {
              'items': [
                {..._summary('o1')}
                  ..remove('imageUrl')
                  ..remove('itemNames')
                  ..remove('itemCount'),
              ],
              'nextCursor': null,
            }
          : null,
    );
    await t.pumpScreen(const OrdersScreen(), overrides: _overrides(http));
    await _settle(t);
    expect(find.text('طلب JZ-261110-0007'), findsOneWidget);
    expect(t.widget<CatalogImage>(find.byType(CatalogImage).first).url, isNull);
    expect(find.textContaining('أخرى'), findsNothing);
  });

  testWidgets('a pickup order: the pickup point with its hours and the store phone («اتصال بالمتجر»)', (t) async {
    final launched = <Uri>[];
    final http = FakeHttp((r) {
      if (r.path != '/v1/customer/orders/o1') return null;
      return {
        ...orderJson('o1', status: 'ready', paymentStatus: 'captured', paymentId: 'pay1'),
        'fulfilment': 'pickup',
        'address': null,
        'window': null,
        'pickupPoint': {
          'name': ar('ملحمة النخبة · الياسمين'),
          'address': ar('الرياض، حي الياسمين'),
          'location': {'latitude': 24.82, 'longitude': 46.64},
          'phone': '+966500000009',
          'hours': {'start': '10:00', 'end': '23:00'},
        },
      };
    });
    await t.pumpScreen(
      const OrderDetailScreen(id: 'o1'),
      overrides: [
        ..._overrides(http),
        urlLauncherProvider.overrideWithValue((uri) async {
          launched.add(uri);
          return true;
        }),
      ],
    );
    await _settle(t);
    await t.scrollUntilVisible(find.text('اتصال بالمتجر'), 300, scrollable: find.byType(Scrollable).first);
    expect(find.text('ملحمة النخبة · الياسمين'), findsWidgets);
    expect(find.text('الاستلام من 10:00 ص إلى 11:00 م'), findsOneWidget);
    await t.tap(find.text('اتصال بالمتجر'));
    await t.pump();
    expect(launched.single, Uri(scheme: 'tel', path: '+966500000009'));
  });

  testWidgets('the order detail shows the coupon and its discount as the order carries them', (t) async {
    final http = FakeHttp(
      (r) => r.path == '/v1/customer/orders/o1'
          ? {
              ...orderJson('o1', status: 'confirmed', paymentStatus: 'captured', paymentId: 'pay1'),
              'couponCode': 'JAZLA10',
              'discountHalalas': 1080,
              'totalHalalas': 11220,
            }
          : null,
    );
    await t.pumpScreen(const OrderDetailScreen(id: 'o1'), overrides: _overrides(http));
    await _settle(t);
    await t.scrollUntilVisible(find.text('الخصم (JAZLA10)'), 300, scrollable: find.byType(Scrollable).first);
    expect(find.text('-10.80 ر.س'), findsOneWidget);
    expect(find.text('112.20 ر.س'), findsWidgets);
  });

  testWidgets('a reserved animal order (#167) takes the deposit and the visit fee off the total', (t) async {
    final json = {
      ...orderJson('o1', status: 'confirmed', paymentStatus: 'captured', paymentId: 'pay1'),
      'source': 'animal',
      'reservedAnimalId': '3f6d1c2a-9b1e-4c3e-a7c0-1e2f3a4b5c6d',
      'depositHalalas': 50000,
      'visitFeeCreditHalalas': 5000,
      'totalHalalas': 159000,
    };
    final http = FakeHttp((r) => r.path == '/v1/customer/orders/o1' ? json : null);
    final o = (await t.runAsync(() => ApiOrderRepository(apiFor(http)).detail('o1')))!.order;
    expect((o.reservedAnimalId, o.deposit, o.visitFeeCredit), ('3f6d1c2a-9b1e-4c3e-a7c0-1e2f3a4b5c6d', 50000, 5000));
    await t.pumpScreen(const OrderDetailScreen(id: 'o1'), overrides: _overrides(http));
    await _settle(t);
    await t.scrollUntilVisible(find.text('-500.00 ر.س'), 300, scrollable: find.byType(Scrollable).first);
    expect(find.text('-50.00 ر.س'), findsOneWidget);
    expect(find.text('1,590.00 ر.س'), findsWidgets);
  });

  test('a cooked line shows its dish (cook); no cookingJob maps to null', () async {
    final http = FakeHttp((r) => orderJson('o1', status: 'confirmed', cook: dishJson('d1', 'كبسة')));
    final d = await ApiOrderRepository(apiFor(http)).detail('o1');
    expect(d.order.items.single.cook!.ar, 'كبسة');
    expect(d.cookingJob, isNull);
  });

  testWidgets('an occasion order (#122): the services row, what was paid and the cash on receipt', (t) async {
    final http = FakeHttp(
      (r) => r.path == '/v1/customer/orders/o1'
          ? {
              ...orderJson('o1', paymentStatus: 'initiated', paymentId: 'pay1'),
              'orderType': 'occasion',
              'expiresAt': null,
              'occasionRequestId': '0b6c5e1a-2f3d-4e5f-8a9b-1c2d3e4f5a6b',
              'serviceFeeHalalas': 2000,
              'totalHalalas': 14300,
              'paidHalalas': 4290,
              'cashToCollectHalalas': 10010,
            }
          : null,
    );
    await t.pumpScreen(const OrderDetailScreen(id: 'o1'), overrides: _overrides(http));
    await _settle(t);
    await t.scrollUntilVisible(
      find.text('الخدمات (ذبح وتقطيع وتغليف)'),
      300,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('20.00 ر.س'), findsOneWidget);
    await t.scrollUntilVisible(
      find.textContaining('المدفوع 42.90 ر.س'),
      300,
      scrollable: find.byType(Scrollable).first,
    );
    expect(find.text('يُدفع 100.10 ر.س نقدًا عند الاستلام.'), findsOneWidget);
    // «المدفوع …» replaces the plain «مدفوع», which the deposit alone isn't.
    expect(find.textContaining(RegExp('(^| )مدفوع')), findsNothing);
    // While its first payment is open, «إكمال الدفع» opens the request, which pays it.
    await t.tap(find.text('إكمال الدفع'));
    await t.pumpAndSettle();
    expect(find.text('route:/occasions/0b6c5e1a-2f3d-4e5f-8a9b-1c2d3e4f5a6b'), findsOneWidget);
  });

  testWidgets('an occasion order: «إلغاء الطلب» opens the request, which cancels it', (t) async {
    final http = FakeHttp(
      (r) => r.path == '/v1/customer/orders/o1'
          ? {
              ...orderJson('o1', status: 'confirmed', paymentStatus: 'paid'),
              'orderType': 'occasion',
              'occasionRequestId': 'occ1',
              'canCancel': true,
            }
          : null,
    );
    await t.pumpScreen(const OrderDetailScreen(id: 'o1'), overrides: _overrides(http));
    await _settle(t);
    await t.tap(find.text('إلغاء الطلب'));
    await t.pumpAndSettle();
    expect(find.text('route:/occasions/occ1'), findsOneWidget);
    expect(http.requests.where((r) => r.path.endsWith('/cancel')), isEmpty);
  });

  test('cookingJob (#127): stage, the steps with their times, the kitchen and due time; job is ignored', () async {
    final http = FakeHttp(
      (r) => {
        ...orderJson('o1', status: 'preparing'),
        'cookingJob': {
          'stage': 'cooking',
          'kitchenName': ar('مطبخ الريف'),
          'dueAt': '2026-12-24T12:00:00.000Z',
          'stages': [
            {'stage': 'preparing', 'at': '2026-12-24T09:00:00.000Z'},
            {'stage': 'at_kitchen', 'at': '2026-12-24T09:40:00.000Z'},
            {'stage': 'cooking', 'at': '2026-12-24T10:10:00.000Z'},
            {'stage': 'ready', 'at': null},
            {'stage': 'on_the_way', 'at': null},
          ],
          'job': null,
        },
      },
    );
    final j = (await ApiOrderRepository(apiFor(http)).detail('o1')).cookingJob!;
    expect(j.stage, CookingStage.cooking);
    expect(j.kitchenName!.ar, 'مطبخ الريف');
    expect(j.dueAt, DateTime.utc(2026, 12, 24, 12));
    expect(
      [for (final s in j.stages) s.stage],
      [
        CookingStage.preparing,
        CookingStage.atKitchen,
        CookingStage.cooking,
        CookingStage.ready,
        CookingStage.onTheWay,
      ],
    );
    expect(j.stages[1].at, DateTime.utc(2026, 12, 24, 9, 40));
    expect(j.stages[3].at, isNull);
  });

  test('cookingJob with no kitchen yet keeps a null kitchen name', () async {
    final http = FakeHttp(
      (r) => {
        ...orderJson('o1', status: 'confirmed'),
        'cookingJob': {
          'stage': 'preparing',
          'kitchenName': null,
          'dueAt': '2026-12-24T12:00:00.000Z',
          'stages': [
            {'stage': 'preparing', 'at': null},
          ],
          'job': null,
        },
      },
    );
    final j = (await ApiOrderRepository(apiFor(http)).detail('o1')).cookingJob!;
    expect((j.stage, j.kitchenName), (CookingStage.preparing, null));
  });
}
