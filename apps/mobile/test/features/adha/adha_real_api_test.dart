import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/adha/data/adha_repository.dart';
import 'package:jazlah/features/adha/domain/adha.dart';
import 'package:jazlah/features/adha/presentation/adha_providers.dart';
import 'package:jazlah/features/cart/data/api_cart_repository.dart';
import 'package:jazlah/features/cart/domain/cart.dart';
import 'package:jazlah/features/checkout/data/api_checkout_repository.dart';
import 'package:jazlah/features/checkout/data/api_order_repository.dart';
import 'package:jazlah/features/orders/data/cancellation_repository.dart';
import 'package:jazlah/features/product/data/product_repository.dart';
import 'package:jazlah/features/product/domain/product.dart';

import '../../helpers/fake_api.dart';

/// ADH-MOB-1 #133 on the generated client from #131: the Api* repositories over a fake HTTP layer answering the
/// bodies of docs/contracts/v11-part3/adha.md (§3.1, §3.2, §4.2 to §4.6), and every contract error as an ApiError.

const Map<String, Object?> _slot1 = {
  'id': 'a1b2c3d4-0000-4000-8000-000000000001',
  'start': '07:00',
  'end': '11:00',
  'capacity': 30,
  'remaining': 0,
  'isAvailable': false,
};
const Map<String, Object?> _slot2 = {
  'id': 'a1b2c3d4-0000-4000-8000-000000000002',
  'start': '13:00',
  'end': '17:00',
  'capacity': 20,
  'remaining': 12,
  'isAvailable': true,
};

/// §3.1.
const Map<String, Object?> _season = {
  'hijriYear': 1448,
  'phase': 'early',
  'bookingOpensAt': '2027-04-25T21:00:00.000Z',
  'earlyBookingEndsAt': '2027-05-05T20:59:59.000Z',
  'lastBookingDate': '2027-05-15',
  'eidDate': '2027-05-16',
  'cancelUntilHoursBefore': 48,
  'days': [
    {
      'date': '2027-05-16',
      'label': {'ar': 'يوم العيد', 'en': 'Eid day'},
      'hijriDay': 10,
      'methods': 'both',
      'cookingAllowed': false,
      'slots': [
        {'start': '07:00', 'end': '11:00'},
        {'start': '13:00', 'end': '17:00'},
      ],
    },
  ],
};

/// §3.2.
const Map<String, Object?> _vendorDays = {
  'vendorId': 'v1',
  'phase': 'direct',
  'days': [
    {
      'date': '2027-05-16',
      'label': {'ar': 'يوم العيد', 'en': 'Eid day'},
      'hijriDay': 10,
      'methods': 'both',
      'cookingAllowed': false,
      'capacity': 50,
      'remaining': 12,
      'isAvailable': true,
      'slots': [_slot1, _slot2],
      'cuts': [
        {
          'cutId': '0b8e1d52-7c41-4a3e-9f10-2a6b5c4d3e21',
          'name': {'ar': 'أرباع', 'en': 'Quarters'},
          'available': true,
          'unavailableReason': null,
        },
        {
          'cutId': '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d',
          'name': {'ar': 'مفروم', 'en': 'Minced'},
          'available': false,
          'unavailableReason': {
            'ar': 'هذا التقطيع غير متاح في هذا اليوم',
            'en': 'This cut is not available on this day',
          },
        },
      ],
    },
  ],
};

/// §4.3: an Adha cart's season day.
Map<String, Object?> _adhaDay({String? reason}) => {
  'date': '2027-05-16',
  'isAvailable': reason == null,
  'reason': reason,
  'window': {'start': '07:00', 'end': '17:00'},
  'label': {'ar': 'يوم العيد', 'en': 'Eid day'},
  'hijriDay': 10,
  'slots': [_slot1, _slot2],
};

Map<String, Object?> _adhaLine() => {...cartLineJson('l1', productId: 'adha-1'), 'orderType': 'adha'};

/// The cart after §4.4's PATCH: `fulfilment.slot` set.
Map<String, Object?> _adhaCart() => cartJson(
  lines: [_adhaLine()],
  fulfilment: {
    'method': 'delivery',
    'addressId': 'a1',
    'date': '2027-05-16',
    'window': {'start': '13:00', 'end': '17:00'},
    'slot': {'id': _slot2['id'], 'start': '13:00', 'end': '17:00'},
    'pickupPoint': null,
  },
);

Future<ApiError> _error(Future<Object?> f) async {
  try {
    await f;
  } on ApiError catch (e) {
    return e;
  }
  fail('no ApiError');
}

void main() {
  group('season §3.1', () {
    test('GET /v1/public/adha-season maps the contract body', () async {
      final http = FakeHttp((r) => r.path == '/v1/public/adha-season' ? _season : null);
      final s = (await ApiAdhaRepository(apiFor(http)).season())!;
      expect(http.to('/v1/public/adha-season').single.method, 'GET');
      expect(s.hijriYear, 1448);
      expect(s.phase, AdhaPhase.early);
      expect(s.bookingOpensAt, DateTime.utc(2027, 4, 25, 21));
      expect(s.earlyBookingEndsAt, DateTime.utc(2027, 5, 5, 20, 59, 59));
      expect(s.lastBookingDate, '2027-05-15');
      expect(s.eidDate, '2027-05-16');
      expect(s.cancelUntilHoursBefore, 48);
      final d = s.days.single;
      expect(d.date, '2027-05-16');
      expect(d.label.en, 'Eid day');
      expect(d.hijriDay, 10);
      expect(d.methods, Fulfilment.both);
      expect(d.cookingAllowed, isFalse);
      expect([for (final w in d.slots) '${w.start}-${w.end}'], ['07:00-11:00', '13:00-17:00']);
    });

    test('a null earlyBookingEndsAt is no early phase', () async {
      final http = FakeHttp((r) => {..._season, 'earlyBookingEndsAt': null, 'phase': 'direct'});
      final s = (await ApiAdhaRepository(apiFor(http)).season())!;
      expect(s.earlyBookingEndsAt, isNull);
      expect(s.phase, AdhaPhase.direct);
    });

    for (final (status, code) in [(404, 'NOT_FOUND'), (404, 'FEATURE_DISABLED')]) {
      test('$code: no season to show (null)', () async {
        final http = FakeHttp((r) => apiError(status, code, details: {'feature': 'adha'}));
        expect(await ApiAdhaRepository(apiFor(http)).season(), isNull);
      });
    }

    test('another failure is an ApiError', () async {
      final http = FakeHttp((r) => apiError(503, 'SERVICE_UNAVAILABLE'));
      expect((await _error(ApiAdhaRepository(apiFor(http)).season())).code, 'SERVICE_UNAVAILABLE');
    });
  });

  group('vendor days §3.2', () {
    test('GET /v1/public/adha-season/days?vendorId&productId maps the contract body', () async {
      final http = FakeHttp((r) => r.path == '/v1/public/adha-season/days' ? _vendorDays : null);
      final res = await ApiAdhaRepository(apiFor(http)).days(vendorId: 'v1', productId: 'adha-1');
      final req = http.to('/v1/public/adha-season/days').single;
      expect(req.queryParameters, {'vendorId': 'v1', 'productId': 'adha-1'});
      expect(res.vendorId, 'v1');
      expect(res.phase, AdhaPhase.direct);
      final d = res.days.single;
      expect((d.date, d.hijriDay, d.capacity, d.remaining, d.isAvailable), ('2027-05-16', 10, 50, 12, true));
      expect(d.label.ar, 'يوم العيد');
      expect(d.methods, Fulfilment.both);
      expect(d.cookingAllowed, isFalse);
      expect(
        [for (final s in d.slots) (s.id, s.start, s.end, s.capacity, s.remaining, s.isAvailable)],
        [
          (_slot1['id'], '07:00', '11:00', 30, 0, false),
          (_slot2['id'], '13:00', '17:00', 20, 12, true),
        ],
      );
      expect(d.cuts.first.available, isTrue);
      expect(d.cuts.first.unavailableReason, isNull);
      expect(d.cuts.last.available, isFalse);
      expect(d.cuts.last.unavailableReason!.en, 'This cut is not available on this day');
    });

    test('productId is left out when not known', () async {
      final http = FakeHttp((r) => _vendorDays);
      await ApiAdhaRepository(apiFor(http)).days(vendorId: 'v1');
      expect(http.requests.single.queryParameters, {'vendorId': 'v1'});
    });

    for (final (status, code) in [(404, 'FEATURE_DISABLED'), (404, 'NOT_FOUND'), (400, 'VALIDATION_FAILED')]) {
      test('$code is an ApiError', () async {
        final http = FakeHttp((r) => apiError(status, code));
        expect((await _error(ApiAdhaRepository(apiFor(http)).days(vendorId: 'v1'))).code, code);
      });
    }
  });

  test('the provider uses the API without mocks', () {
    final c = ProviderContainer(overrides: [adhaMocksProvider.overrideWithValue(false), apiOn(FakeHttp((_) => null))]);
    addTearDown(c.dispose);
    expect(c.read(adhaRepositoryProvider), isA<ApiAdhaRepository>());
  });

  test('product detail: orderType adha (#126)', () async {
    final http = FakeHttp((r) => {...productJson('adha-1'), 'orderType': 'adha'});
    final p = await ApiProductRepository(apiFor(http)).product('adha-1');
    expect(p.orderType, 'adha');
  });

  group('cart isolation §4.2', () {
    test('ADHA_CART_ISOLATED, then the same POST with replaceCart: true', () async {
      final http = FakeHttp((r) {
        if (r.path != '/v1/customer/cart/items') return null;
        return jsonBody(r)['replaceCart'] == true
            ? HttpAnswer(201, cartJson(lines: [_adhaLine()]))
            : apiError(409, 'ADHA_CART_ISOLATED', details: {'cartOrderType': 'ready_meat', 'productOrderType': 'adha'});
      });
      final cart = ApiCartRepository(apiFor(http));
      const item = CartItemInput(productId: 'adha-1', sizeId: 'sz-1');
      final e = await _error(cart.add(item));
      expect(e.code, CartError.adhaIsolated);
      expect(e.details, {'cartOrderType': 'ready_meat', 'productOrderType': 'adha'});
      expect(jsonBody(http.requests.first).containsKey('replaceCart'), isFalse);
      final c = await cart.add(item, replace: true);
      expect(jsonBody(http.requests.last)['replaceCart'], isTrue);
      expect(c.lines.single.item.productId, 'adha-1');
    });

    test('fulfilment.slot maps to the choice, null on ordinary carts', () async {
      final http = FakeHttp((r) => _adhaCart());
      final f = (await ApiCartRepository(apiFor(http)).get()).fulfilment!;
      expect(f.slotId, _slot2['id']);
      expect((f.slot!.start, f.slot!.end), ('13:00', '17:00'));
    });
  });

  group('days and slots §4.3, §4.4', () {
    test("an Adha cart's day carries label, hijriDay and slots; ordinary days none", () async {
      final http = FakeHttp(
        (r) => {
          'items': [_adhaDay(), dayJson('2026-11-11')],
        },
      );
      final days = await ApiCheckoutRepository(apiFor(http)).days(Fulfilment.delivery);
      expect('${http.requests.single.queryParameters['method']}', 'delivery'); // the enum's toString is its wire value
      final d = days.first;
      expect((d.date, d.available, d.hijriDay), ('2027-05-16', true, 10));
      expect(d.label!.en, 'Eid day');
      expect((d.window!.start, d.window!.end), ('07:00', '17:00'));
      expect(
        [for (final s in d.slots) (s.id, s.remaining, s.isAvailable)],
        [
          (_slot1['id'], 0, false),
          (_slot2['id'], 12, true),
        ],
      );
      expect((days.last.label, days.last.hijriDay), (null, null));
      expect(days.last.slots, isEmpty);
    });

    for (final reason in ['FULL', 'PAST_CUTOFF', 'CUT_NOT_ALLOWED', 'COOKING_NOT_ALLOWED']) {
      test('reason $reason comes through', () async {
        final http = FakeHttp(
          (r) => {
            'items': [_adhaDay(reason: reason)],
          },
        );
        final d = (await ApiCheckoutRepository(apiFor(http)).days(Fulfilment.pickup)).single;
        expect((d.available, d.reason), (false, reason));
      });
    }

    test('PATCH /v1/customer/cart/fulfilment sends slotId; the cart answers its slot', () async {
      final http = FakeHttp((r) => r.path == '/v1/customer/cart/fulfilment' ? _adhaCart() : null);
      final cart = await ApiCheckoutRepository(apiFor(http)).save(
        FulfilmentChoice(method: Fulfilment.delivery, date: '2027-05-16', addressId: 'a1', slotId: '${_slot2['id']}'),
      );
      final req = http.to('/v1/customer/cart/fulfilment').single;
      expect(req.method, 'PATCH');
      expect(jsonBody(req), {'method': 'delivery', 'addressId': 'a1', 'date': '2027-05-16', 'slotId': _slot2['id']});
      expect(cart.fulfilment!.slotId, _slot2['id']);
    });

    test('an ordinary choice sends no slotId', () async {
      final http = FakeHttp((r) => cartJson(lines: [cartLineJson('l1')]));
      await ApiCheckoutRepository(
        apiFor(http),
      ).save(const FulfilmentChoice(method: Fulfilment.pickup, date: '2026-11-11'));
      expect(jsonBody(http.requests.single).containsKey('slotId'), isFalse);
    });

    for (final (status, code, details) in <(int, String, Object)>[
      (422, 'ADHA_SLOT_REQUIRED', {'reason': 'missing'}),
      (422, 'ADHA_SLOT_REQUIRED', {'reason': 'notOnDate'}),
      (422, 'ADHA_SLOT_REQUIRED', {'reason': 'notAdhaCart'}),
      (409, 'DAY_NOT_AVAILABLE', {'reason': 'NOT_SEASON_DAY'}),
      (409, 'DAY_NOT_AVAILABLE', {'reason': 'PAST_CUTOFF'}),
      (409, 'DAY_FULL', {'slotId': _slot2['id'], 'remaining': 0}),
      (
        422,
        'ADHA_CUT_NOT_ALLOWED',
        {
          'date': '2027-05-16',
          'lineIds': ['l1'],
          'allowedCutIds': ['c1'],
        },
      ),
      (
        422,
        'ADHA_COOKING_NOT_ALLOWED',
        {
          'date': '2027-05-16',
          'lineIds': ['l1'],
        },
      ),
      (422, 'FULFILMENT_NOT_SUPPORTED', <String, Object>{}),
      (503, 'ORDERING_PAUSED', <String, Object>{}),
      (422, 'ITEM_UNAVAILABLE', <String, Object>{}),
    ]) {
      test('save: $code $details is an ApiError', () async {
        final http = FakeHttp((r) => apiError(status, code, details: details));
        final e = await _error(
          ApiCheckoutRepository(apiFor(http)).save(
            const FulfilmentChoice(method: Fulfilment.delivery, date: '2027-05-16', addressId: 'a1', slotId: 's'),
          ),
        );
        expect(e.code, code);
        expect(e.details, details);
      });
    }
  });

  group('placing and cancelling §4.4 to §4.6', () {
    for (final (status, code, details) in <(int, String, Object?)>[
      (422, 'PAYMENT_METHOD_NOT_AVAILABLE', {'method': 'cod'}),
      (409, 'DAY_FULL', {'slotId': _slot2['id'], 'remaining': 0}),
      (422, 'ITEM_UNAVAILABLE', null),
    ]) {
      test('place: $code is an ApiError', () async {
        final http = FakeHttp((r) => apiError(status, code, details: details));
        final e = await _error(ApiOrderRepository(apiFor(http)).place(idempotencyKey: 'k', paymentMethod: 'cod'));
        expect(e.code, code);
        expect(e.details, details);
      });
    }

    test('order detail: adha maps to AdhaOrderInfo, null on other orders', () async {
      final http = FakeHttp(
        (r) => switch (r.path) {
          '/v1/customer/orders/o1' => {
            ...orderJson('o1', status: 'new'),
            'orderType': 'adha',
            'canCancel': true,
            'adha': {
              'slotId': _slot2['id'],
              'slotStart': '13:00',
              'slotEnd': '17:00',
              'cancelUntil': '2027-05-14T10:00:00.000Z',
            },
          },
          '/v1/customer/orders/o2' => orderJson('o2'),
          _ => null,
        },
      );
      final repo = ApiOrderRepository(apiFor(http));
      final d = await repo.detail('o1');
      expect(d.canCancel, isTrue);
      expect((d.adha!.slotId, d.adha!.slotStart, d.adha!.slotEnd), (_slot2['id'], '13:00', '17:00'));
      expect(d.adha!.cancelUntil, DateTime.utc(2027, 5, 14, 10));
      expect((await repo.detail('o2')).adha, isNull);
    });

    test('ADHA_CANCEL_WINDOW_CLOSED on the quote and the cancel is an ApiError with cancelUntil', () async {
      const details = {'cancelUntil': '2027-05-14T10:00:00.000Z'};
      final http = FakeHttp((r) => apiError(409, AdhaError.cancelWindowClosed, details: details));
      final repo = ApiOrderRepository(apiFor(http));
      final q = await _error(repo.quote('o1'));
      expect(q.code, AdhaError.cancelWindowClosed);
      expect(q.details, details);
      final c = await _error(
        repo.cancel('o1', reason: CancelReason.values.first, to: RefundDestination.original, idempotencyKey: 'k'),
      );
      expect(c.code, AdhaError.cancelWindowClosed);
      expect(c.details, details);
      expect(http.to('/v1/customer/orders/o1/cancel').single.method, 'POST');
    });
  });
}
