import 'package:dio/dio.dart';
import 'package:flutter/widgets.dart' show Size;
import 'package:flutter_test/flutter_test.dart';
import 'package:jazla_api/jazla_api.dart' show JazlaApi;
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/occasions/data/occasions_repository.dart';
import 'package:jazlah/features/occasions/domain/occasion.dart';
import 'package:jazlah/features/occasions/presentation/occasion_detail_screen.dart';
import 'package:jazlah/features/occasions/presentation/occasions_providers.dart';

import '../../helpers/fake_api.dart';
import '../../helpers/pump_screen.dart';

/// OCC-MOB-1 #124 on the generated client (#121): each endpoint's path, query and body, the contract JSON (§5.1, §5.3)
/// mapped into the domain, and the contract's error codes as [ApiError].

const _id = '0b6c5e1a-2f3d-4e5f-8a9b-1c2d3e4f5a6b';
const _product = 'a1f0c2d4-5b6e-4f70-8a91-b2c3d4e5f607';
const _size = '5e1f2a3b-4c5d-4e6f-8091-a2b3c4d5e6f7';
const _cut = 'c7d8e9f0-1a2b-4c3d-8e4f-5a6b7c8d9e0f';

Map<String, Object?> _type() => {
  'id': '5d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10',
  'code': 'aqiqah',
  'name': ar('عقيقة', 'Aqiqah'),
};

Map<String, Object?> _line() => {
  'id': null,
  'productId': _product,
  'name': ar('خروف نعيمي', 'Naemi lamb'),
  'imageUrl': 'https://cdn.jazla-sa.com/p/naemi.jpg',
  'size': {'id': _size, 'approxWeightGrams': 18000, 'tag': ar('وسط', 'Medium')},
  'cutting': {'id': _cut, 'name': ar('تقطيع ثلاجة', 'Fridge cut')},
  'packaging': 'vacuum',
  'exclusions': <Object>[],
  'cookDish': null,
  'quantity': 2,
  'estimateUnitPriceHalalas': 150000,
  'unitPriceHalalas': 150000,
  'cookExtraHalalas': 0,
  'totalHalalas': 300000,
};

List<Map<String, Object?>> _breakdown() => [
  {'kind': 'line', 'label': ar('2 × خروف نعيمي', '2 × Naemi lamb'), 'amountHalalas': 300000},
  {'kind': 'delivery', 'label': ar('التوصيل', 'Delivery'), 'amountHalalas': 2500},
  {'kind': 'vat', 'label': ar('شامل ضريبة القيمة المضافة 15%', 'Includes 15% VAT'), 'amountHalalas': 39457},
];

/// §5.1 estimate, Ex A.
Map<String, Object?> _estimate() => {
  'lines': [_line()],
  'breakdown': _breakdown(),
  'totalHalalas': 302500,
  'vatHalalas': 39457,
  'depositPct': 30,
  'depositHalalas': 90750,
  'balanceHalalas': 211750,
  'needsQuote': false,
  'reviewReason': null,
};

/// §5.3 the detail, Ex A after the deposit.
Map<String, Object?> _detail({String status = 'deposit_paid', List<String>? actions}) => {
  'id': _id,
  'number': 'OC-1042',
  'status': status,
  'type': _type(),
  'summary': ar('2 × خروف نعيمي', '2 × Naemi lamb'),
  'hostName': 'أبو خالد',
  'guestCount': 60,
  'carcasses': 2,
  'city': ar('الرياض'),
  'eventDate': '2027-01-14',
  'window': {'start': '12:00', 'end': '14:00'},
  'fulfilment': 'delivery',
  'address': {
    'savedAddressId': 'c3d1e2f3-0a4b-4c5d-9e6f-7a8b9c0d1e2f',
    'label': 'البيت',
    'city': 'الرياض',
    'district': 'الياسمين',
    'text': 'الرياض، الياسمين، شارع 12',
    'latitude': 24.82,
    'longitude': 46.64,
  },
  'pickupPoint': null,
  'locationNote': 'استراحة الياسمين، البوابة الشرقية',
  'notes': null,
  'lines': [
    {..._line(), 'id': 'e1f20304-a5b6-4c7d-8e9f-0a1b2c3d4e5f'},
  ],
  'breakdown': _breakdown(),
  'estimateHalalas': 302500,
  'quotedHalalas': 302500,
  'totalHalalas': 302500,
  'vatHalalas': 39457,
  'reviewReason': null,
  'changeRequestNote': null,
  'quote': {
    'carcassUnitHalalas': null,
    'servicesHalalas': 0,
    'deliveryHalalas': 2500,
    'note': null,
    'quotedAt': '2027-01-04T09:00:00.000Z',
    'expiresAt': '2027-01-06T09:00:00.000Z',
  },
  'quoteExpiresAt': '2027-01-06T09:00:00.000Z',
  'depositPct': 30,
  'depositHalalas': 90750,
  'balanceHalalas': 211750,
  'paidHalalas': 90750,
  'balanceStatus': 'due',
  'balanceOpensAt': '2027-01-04T09:06:10.000Z',
  'balanceDueAt': '2027-01-12T21:00:00.000Z',
  'balanceMethod': null,
  'payments': [
    {
      'part': 'deposit',
      'status': 'paid',
      'amountHalalas': 90750,
      'refundedHalalas': 0,
      'method': 'mada',
      'paidAt': '2027-01-04T09:06:10.000Z',
      'opensAt': null,
    },
    {
      'part': 'balance',
      'status': 'due',
      'amountHalalas': 211750,
      'refundedHalalas': 0,
      'method': null,
      'paidAt': null,
      'opensAt': '2027-01-04T09:06:10.000Z',
    },
  ],
  'paymentMethods': ['mada', 'card', 'cod'],
  'refunds': <Object>[],
  'refundOnCancelHalalas': 90750,
  'allowedActions': actions ?? ['pay_balance', 'choose_cod_balance', 'cancel'],
  'orderId': '7f1e2d3c-4b5a-4968-8776-655443322110',
  'orderNumber': 'JZ-270104-0007',
  'cancelledBy': null,
  'cancelReason': null,
  'timeline': [
    {
      'kind': 'created',
      'at': '2027-01-04T09:00:00.000Z',
      'actor': {'type': 'customer', 'name': 'أبو خالد'},
      'note': null,
    },
    {
      'kind': 'deposit_paid',
      'at': '2027-01-04T09:06:10.000Z',
      'actor': {'type': 'system', 'name': null},
      'note': null,
    },
  ],
  'createdAt': '2027-01-04T09:00:00.000Z',
  'updatedAt': '2027-01-04T09:06:10.000Z',
};

const _lines = [
  OccasionLineInput(productId: _product, sizeId: _size, quantity: 2, cuttingStyleId: _cut, packaging: 'vacuum'),
];

const _submit = OccasionRequestInput(
  typeId: '5d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10',
  hostName: ' أبو خالد ',
  guestCount: 60,
  eventDate: '2027-01-14',
  window: (start: '12:00', end: '14:00'),
  fulfilment: OccasionFulfilment.delivery,
  addressId: 'c3d1e2f3-0a4b-4c5d-9e6f-7a8b9c0d1e2f',
  locationNote: 'استراحة الياسمين، البوابة الشرقية',
  lines: _lines,
);

(ApiOccasionsRepository, FakeHttp) _repo(Object? Function(RequestOptions r) handler) {
  final http = FakeHttp(handler);
  return (
    ApiOccasionsRepository(JazlaApi(dio: Dio(BaseOptions(baseUrl: 'http://api.test'))..httpClientAdapter = http)),
    http,
  );
}

Future<ApiError> _error(Future<Object?> f) async {
  try {
    await f;
  } on ApiError catch (e) {
    return e;
  }
  fail('expected an ApiError');
}

void main() {
  test('types: GET /v1/public/occasions/types; an empty list is valid', () async {
    var empty = false;
    final (repo, http) = _repo(
      (r) => {
        'items': empty
            ? <Object>[]
            : [
                {
                  ..._type(),
                  'description': ar('ذبيحة المولود', 'For a newborn'),
                  'imageUrl': null,
                },
              ],
      },
    );
    final t = (await repo.types()).single;
    expect((t.id, t.code, t.name.en), ('5d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10', 'aqiqah', 'Aqiqah'));
    expect(http.to('/v1/public/occasions/types').single.method, 'GET');
    empty = true;
    expect(await repo.types(), isEmpty);
  });

  test('products: GET /v1/customer/occasions/products in the public product shape, in order', () async {
    final (repo, http) = _repo(
      (r) => {
        'items': [productJson('p2'), productJson('p1')],
      },
    );
    final p = await repo.products();
    expect([for (final e in p) e.id], ['p2', 'p1']);
    expect((p.first.sizes.single.priceHalalas, p.first.defaultSizeId), (145000, 'sz-1'));
    expect(http.to('/v1/customer/occasions/products'), hasLength(1));
  });

  test('availability: the query; addressId only for delivery; pickupPoint and the days mapped', () async {
    final (repo, http) = _repo(
      (r) => r.uri.queryParameters['fulfilment'] == 'pickup'
          ? {
              'covered': true,
              'earliestDate': '2027-01-11',
              'days': [
                {'date': '2027-01-11', 'status': 'available', 'remaining': 14},
              ],
              'arrivalWindows': [
                {'start': '08:00', 'end': '10:00'},
              ],
              'pickupPoint': {
                'name': ar('جزلة - فرع الملقا', 'Jazlah - Al Malqa'),
                'address': ar('الرياض، الملقا، طريق أنس بن مالك', 'Riyadh, Al Malqa, Anas Ibn Malik Rd'),
                'latitude': 24.8105,
                'longitude': 46.6122,
              },
            }
          : {
              'covered': true,
              'earliestDate': '2027-01-11',
              'days': [
                {'date': '2027-01-11', 'status': 'available', 'remaining': 14},
                {'date': '2027-01-12', 'status': 'full', 'remaining': 0},
                {'date': '2027-01-15', 'status': 'closed', 'remaining': 0},
              ],
              'arrivalWindows': [
                {'start': '08:00', 'end': '10:00'},
                {'start': '12:00', 'end': '14:00'},
              ],
              'pickupPoint': null,
            },
    );
    final d = await repo.availability(fulfilment: OccasionFulfilment.delivery, addressId: 'a1');
    expect(http.requests.last.uri.queryParameters, {'fulfilment': 'delivery', 'addressId': 'a1'});
    expect(
      [for (final x in d.days) x.status],
      [
        OccasionDayStatus.available,
        OccasionDayStatus.full,
        OccasionDayStatus.closed,
      ],
    );
    expect(d.arrivalWindows.last, (start: '12:00', end: '14:00'));
    expect(d.pickupPoint, isNull);
    final p = await repo.availability(fulfilment: OccasionFulfilment.pickup, addressId: 'a1');
    expect(http.requests.last.uri.queryParameters, {'fulfilment': 'pickup'});
    expect(p.pickupPoint!.name.en, 'Jazlah - Al Malqa');
  });

  test('availability errors: VALIDATION_FAILED and NOT_FOUND', () async {
    final (repo, _) = _repo(
      (r) => r.uri.queryParameters['addressId'] == null
          ? apiError(
              400,
              'VALIDATION_FAILED',
              details: [
                {'field': 'addressId', 'message': 'required'},
              ],
            )
          : null,
    );
    final v = await _error(repo.availability(fulfilment: OccasionFulfilment.delivery));
    expect(v.code, 'VALIDATION_FAILED');
    expect(v.invalidFields, {'addressId'});
    expect(
      (await _error(repo.availability(fulfilment: OccasionFulfilment.delivery, addressId: 'x'))).code,
      'NOT_FOUND',
    );
  });

  test('estimate: POST /v1/customer/occasions/estimate with only the lines; Ex A mapped', () async {
    final (repo, http) = _repo((r) => _estimate());
    final e = await repo.estimate(const OccasionEstimateInput(lines: _lines));
    final req = http.to('/v1/customer/occasions/estimate').single;
    expect(req.method, 'POST');
    // The generated DTO sends the server's default fulfilment; nothing else unsent goes.
    expect(jsonBody(req), {
      'lines': [
        {
          'productId': _product,
          'sizeId': _size,
          'quantity': 2,
          'cuttingStyleId': _cut,
          'packaging': 'vacuum',
          'exclusionItemIds': <String>[],
        },
      ],
      'fulfilment': 'delivery',
    });
    expect((e.totalHalalas, e.vatHalalas, e.depositHalalas, e.balanceHalalas), (302500, 39457, 90750, 211750));
    expect(e.needsQuote, isFalse);
    expect(e.lines.single.id, isNull);
    expect([for (final b in e.breakdown) b.kind], [BreakdownKind.line, BreakdownKind.delivery, BreakdownKind.vat]);
  });

  test('estimate: the sent optional fields go in the body', () async {
    final (repo, http) = _repo((r) => {..._estimate(), 'needsQuote': true, 'reviewReason': 'notes'});
    final e = await repo.estimate(
      const OccasionEstimateInput(
        lines: _lines,
        fulfilment: OccasionFulfilment.pickup,
        eventDate: '2027-01-14',
        window: (start: '12:00', end: '14:00'),
        notes: 'بدون عظم',
      ),
    );
    final body = jsonBody(http.requests.single);
    expect(body['fulfilment'], 'pickup');
    expect(body['eventDate'], '2027-01-14');
    expect(body['window'], {'start': '12:00', 'end': '14:00'});
    expect(body['notes'], 'بدون عظم');
    expect(body.containsKey('addressId'), isFalse);
    expect((e.needsQuote, e.reviewReason), (true, OccasionReviewReason.notes));
  });

  for (final (status, code) in [
    (404, 'FEATURE_DISABLED'),
    (409, 'ORDERING_PAUSED'),
    (422, 'ADDRESS_NOT_COVERED'),
    (409, 'DAY_NOT_AVAILABLE'),
    (409, 'DAY_FULL'),
    (422, 'OCCASION_PRODUCT_NOT_OFFERED'),
    (409, 'SIZE_UNAVAILABLE'),
    (422, 'OPTION_NOT_IN_PRODUCT'),
    (422, 'COOK_OPTION_INVALID'),
    (422, 'FULFILMENT_NOT_SUPPORTED'),
  ]) {
    test('estimate: $code ($status) is an ApiError', () async {
      final (repo, _) = _repo((r) => apiError(status, code, details: {'reason': 'PAST_CUTOFF', 'lineIndex': 0}));
      final e = await _error(repo.estimate(const OccasionEstimateInput(lines: _lines)));
      expect(e.code, code);
      expect((e.details! as Map)['lineIndex'], 0);
    });
  }

  test('submit: POST /v1/customer/occasions with the Idempotency-Key and the whole body; 201 the detail', () async {
    final (repo, http) = _repo((r) => HttpAnswer(201, _detail(status: 'quoted', actions: ['accept', 'cancel'])));
    final d = await repo.submit(_submit, idempotencyKey: 'k-1');
    final req = http.to('/v1/customer/occasions').single;
    expect(req.method, 'POST');
    expect(req.headers['Idempotency-Key'], 'k-1');
    expect(jsonBody(req), {
      'typeId': '5d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10',
      'hostName': 'أبو خالد',
      'guestCount': 60,
      'eventDate': '2027-01-14',
      'window': {'start': '12:00', 'end': '14:00'},
      'fulfilment': 'delivery',
      'addressId': 'c3d1e2f3-0a4b-4c5d-9e6f-7a8b9c0d1e2f',
      'locationNote': 'استراحة الياسمين، البوابة الشرقية',
      'lines': [
        {
          'productId': _product,
          'sizeId': _size,
          'quantity': 2,
          'cuttingStyleId': _cut,
          'packaging': 'vacuum',
          'exclusionItemIds': <String>[],
        },
      ],
    });
    expect((d.id, d.number, d.status), (_id, 'OC-1042', OccasionStatus.quoted));
    expect(d.allowedActions, [OccasionAction.accept, OccasionAction.cancel]);
    // Without a key, one is made.
    await repo.submit(_submit);
    expect(http.requests.last.headers['Idempotency-Key'], isNotEmpty);
  });

  test('submit errors: VALIDATION_FAILED names the fields; IDEMPOTENCY_KEY_REUSED', () async {
    var reused = false;
    final (repo, _) = _repo(
      (r) => reused
          ? apiError(422, 'IDEMPOTENCY_KEY_REUSED')
          : apiError(
              400,
              'VALIDATION_FAILED',
              details: [
                {'field': 'hostName', 'message': 'short'},
                {'field': 'lines.0.quantity', 'message': 'max'},
              ],
            ),
    );
    final v = await _error(repo.submit(_submit));
    expect(v.invalidFields, {'hostName', 'lines.0.quantity'});
    reused = true;
    expect((await _error(repo.submit(_submit, idempotencyKey: 'k'))).code, 'IDEMPOTENCY_KEY_REUSED');
  });

  test('detail with a linked animal (animals.md §4.4): what is left to pay, net of what the animal prepaid', () async {
    final (repo, _) = _repo(
      (_) => {
        ..._detail(),
        'depositHalalas': 120000,
        'balanceHalalas': 280000,
        'prepaidHalalas': 55000,
        'depositDueHalalas': 65000,
        'balanceDueHalalas': 280000,
        'linkedAnimal': {
          'id': '3f6d1c2a-9b1e-4c3e-a7c0-1e2f3a4b5c6d',
          'number': 'AN-000123',
          'product': {'id': _id, 'nameAr': 'نعيمي', 'nameEn': 'Naimi'},
          'size': {'id': _id, 'nameAr': 'جذع', 'nameEn': 'Jadha'},
          'tagNumber': 'SA-4471',
          'agreedPriceHalalas': 210000,
          'depositHalalas': 50000,
          'visitFeeCreditHalalas': 5000,
          'prepaidHalalas': 55000,
        },
      },
    );
    final d = await repo.detail(_id);
    expect((d.prepaidHalalas, d.depositHalalas, d.balanceHalalas), (55000, 65000, 280000));
  });

  testWidgets('with a linked animal, the buttons ask only for what is left and the prepaid amount shows', (t) async {
    final (repo, _) = _repo(
      (_) => {
        ..._detail(status: 'accepted', actions: ['pay_deposit', 'pay_full', 'cancel']),
        'totalHalalas': 400000,
        'depositHalalas': 120000,
        'balanceHalalas': 280000,
        'prepaidHalalas': 55000,
        'depositDueHalalas': 65000,
        'balanceDueHalalas': 280000,
        'payments': [
          for (final (part, status, amount) in [('deposit', 'due', 65000), ('balance', 'locked', 280000)])
            {
              'part': part,
              'status': status,
              'amountHalalas': amount,
              'refundedHalalas': 0,
              'method': null,
              'paidAt': null,
              'opensAt': null,
            },
        ],
        'paidHalalas': 0,
      },
    );
    await t.pumpScreen(
      const OccasionDetailScreen(id: _id),
      overrides: [occasionsRepositoryProvider.overrideWithValue(repo)],
    );
    t.view.physicalSize = const Size(390, 3000);
    await t.pumpAndSettle();
    expect(find.text('ادفع العربون 650.00 ر.س'), findsOneWidget);
    expect(find.text('ادفع المبلغ كاملًا 3,450.00 ر.س'), findsOneWidget);
    expect(find.text('المدفوع مسبقًا للحيوان المرتبط'), findsOneWidget);
    expect(find.text('550.00 ر.س'), findsOneWidget);
    expect(find.text('4,000.00 ر.س'), findsWidgets);
    expect(find.textContaining('30%'), findsNothing); // 650 is not 30% of the total
  });

  testWidgets('a linked animal shows what it prepaid while the request still waits for its price', (t) async {
    final (repo, _) = _repo(
      (_) => {
        ..._detail(status: 'needs_quote', actions: ['cancel']),
        'prepaidHalalas': 55000,
        'depositHalalas': null,
        'balanceHalalas': null,
        'quote': null,
        'payments': <Object>[],
      },
    );
    await t.pumpScreen(
      const OccasionDetailScreen(id: _id),
      overrides: [occasionsRepositoryProvider.overrideWithValue(repo)],
    );
    t.view.physicalSize = const Size(390, 3000);
    await t.pumpAndSettle();
    expect(find.text('المدفوع مسبقًا للحيوان المرتبط'), findsOneWidget);
    expect(find.text('550.00 ر.س'), findsOneWidget);
  });

  test('detail: GET /v1/customer/occasions/:id, Ex A after the deposit, field by field', () async {
    final (repo, http) = _repo((r) => r.path == '/v1/customer/occasions/$_id' ? _detail() : null);
    final d = await repo.detail(_id);
    expect(http.requests.single.method, 'GET');
    expect(d.status, OccasionStatus.depositPaid);
    expect((d.type.code, d.hostName, d.guestCount, d.carcasses), ('aqiqah', 'أبو خالد', 60, 2));
    expect((d.eventDate, d.window), ('2027-01-14', (start: '12:00', end: '14:00')));
    expect(d.address!.text, 'الرياض، الياسمين، شارع 12');
    expect(d.lines.single.id, 'e1f20304-a5b6-4c7d-8e9f-0a1b2c3d4e5f');
    expect((d.totalHalalas, d.vatHalalas, d.depositHalalas, d.balanceHalalas), (302500, 39457, 90750, 211750));
    expect(d.quote!.deliveryHalalas, 2500);
    expect(d.quoteExpiresAt, DateTime.utc(2027, 1, 6, 9));
    expect(d.balanceDueAt, DateTime.utc(2027, 1, 12, 21));
    expect(
      [for (final p in d.payments) (p.part, p.status)],
      [
        (OccasionPaymentPartKind.deposit, OccasionPartStatus.paid),
        (OccasionPaymentPartKind.balance, OccasionPartStatus.due),
      ],
    );
    expect(d.payments.first.method, 'mada');
    expect(d.payments.first.paidAt, DateTime.utc(2027, 1, 4, 9, 6, 10));
    expect(d.payments.last.opensAt, DateTime.utc(2027, 1, 4, 9, 6, 10));
    expect((d.balanceOpensAt, d.balanceMethod), (DateTime.utc(2027, 1, 4, 9, 6, 10), null));
    expect(d.paymentMethods, ['mada', 'card', 'cod']);
    expect(d.refundOnCancelHalalas, 90750);
    expect(d.allowedActions, [OccasionAction.payBalance, OccasionAction.chooseCodBalance, OccasionAction.cancel]);
    expect(d.orderNumber, 'JZ-270104-0007');
    expect(d.timeline, hasLength(2));
    expect((await _error(repo.detail('other'))).code, 'NOT_FOUND');
  });

  test('a status this app does not know maps to unknown and offers nothing', () async {
    final (repo, _) = _repo((r) => {..._detail(), 'status': 'on_hold', 'allowedActions': <String>[]});
    final d = await repo.detail(_id);
    expect(d.status, OccasionStatus.unknown);
    expect(d.allowedActions, isEmpty);
  });

  test('list: GET /v1/customer/occasions?cursor, the rows and nextCursor', () async {
    final (repo, http) = _repo(
      (r) => {
        'items': [
          {
            'id': _id,
            'number': 'OC-1042',
            'status': 'quoted',
            'type': _type(),
            'summary': ar('2 × خروف نعيمي', '2 × Naemi lamb'),
            'city': ar('الرياض'),
            'eventDate': '2027-01-14',
            'totalHalalas': 302500,
            'quoteExpiresAt': '2027-01-06T09:00:00.000Z',
            'nextAction': 'accept',
            'hasCooking': true,
            'createdAt': '2027-01-04T09:00:00.000Z',
          },
        ],
        'nextCursor': r.uri.queryParameters['cursor'] == null ? 'c2' : null,
      },
    );
    final first = await repo.list();
    expect(first.nextCursor, 'c2');
    final row = first.items.single;
    expect((row.id, row.number, row.status, row.totalHalalas), (_id, 'OC-1042', OccasionStatus.quoted, 302500));
    expect(row.nextAction, OccasionAction.accept);
    expect(row.hasCooking, isTrue);
    expect(http.requests.single.uri.queryParameters['cursor'], isNull);
    final second = await repo.list(cursor: 'c2');
    expect(http.requests.last.uri.queryParameters['cursor'], 'c2');
    expect(second.nextCursor, isNull);
  });

  test('accept-quote: POST, no body, the detail; OCCASION_QUOTE_EXPIRED and OCCASION_ACTION_NOT_ALLOWED', () async {
    var answer = 0;
    final (repo, http) = _repo(
      (r) => switch (answer) {
        0 => _detail(status: 'accepted', actions: ['pay_deposit', 'pay_full', 'cancel']),
        1 => apiError(409, 'OCCASION_QUOTE_EXPIRED'),
        _ => apiError(409, 'OCCASION_ACTION_NOT_ALLOWED', details: {'status': 'cancelled', 'action': 'accept'}),
      },
    );
    final d = await repo.acceptQuote(_id);
    final req = http.to('/v1/customer/occasions/$_id/accept-quote').single;
    expect(req.method, 'POST');
    expect(d.status, OccasionStatus.accepted);
    answer = 1;
    expect((await _error(repo.acceptQuote(_id))).code, 'OCCASION_QUOTE_EXPIRED');
    answer = 2;
    final e = await _error(repo.acceptQuote(_id));
    expect(e.code, 'OCCASION_ACTION_NOT_ALLOWED');
    expect((e.details! as Map)['action'], 'accept');
  });

  test('request-change: POST {note}; back to needs_quote with change_request', () async {
    final (repo, http) = _repo(
      (r) => {
        ..._detail(status: 'needs_quote', actions: ['cancel']),
        'quote': null,
        'reviewReason': 'change_request',
        'changeRequestNote': 'نبيها 3 بدل 2',
      },
    );
    final d = await repo.requestChange(_id, ' نبيها 3 بدل 2 ');
    final req = http.to('/v1/customer/occasions/$_id/request-change').single;
    expect(jsonBody(req), {'note': 'نبيها 3 بدل 2'});
    expect(
      (d.status, d.reviewReason, d.changeRequestNote),
      (
        OccasionStatus.needsQuote,
        OccasionReviewReason.changeRequest,
        'نبيها 3 بدل 2',
      ),
    );
    expect(d.quote, isNull);
  });

  test('cancel: POST with an Idempotency-Key, {reason, refundTo}; CANCEL_NOT_ALLOWED', () async {
    var refused = false;
    final (repo, http) = _repo(
      (r) => refused
          ? apiError(409, 'CANCEL_NOT_ALLOWED')
          : {
              ..._detail(status: 'cancelled', actions: []),
              'cancelledBy': 'customer',
              'cancelReason': 'تغيّر موعد المناسبة',
              'refundOnCancelHalalas': null,
              'refunds': [
                {
                  'id': 'a7b8c9d0-e1f2-4a3b-8c4d-5e6f7a8b9c0d',
                  'amountHalalas': 90750,
                  'destination': 'wallet',
                  'status': 'succeeded',
                  'createdAt': '2027-01-06T10:00:00.000Z',
                },
              ],
            },
    );
    final d = await repo.cancel(_id, refundTo: 'wallet', reason: 'تغيّر موعد المناسبة');
    final req = http.to('/v1/customer/occasions/$_id/cancel').single;
    expect(req.headers['Idempotency-Key'], isNotEmpty);
    expect(jsonBody(req), {'reason': 'تغيّر موعد المناسبة', 'refundTo': 'wallet'});
    expect(d.status, OccasionStatus.cancelled);
    expect(d.refundOnCancelHalalas, isNull);
    expect(d.refunds.single.amountHalalas, 90750);
    await repo.cancel(_id);
    expect(jsonBody(http.requests.last), isNot(contains('refundTo')));
    refused = true;
    expect((await _error(repo.cancel(_id))).code, 'CANCEL_NOT_ALLOWED');
  });

  // §5.1 pay: the reply, Ex A's deposit pending.
  Map<String, Object?> payReply({String part = 'deposit', bool redirect = true}) => {
    'occasion': {
      ..._detail(status: 'accepted', actions: ['cancel']),
      'paidHalalas': 0,
      'balanceStatus': 'locked',
      'payments': [
        {
          'part': 'deposit',
          'status': 'pending',
          'amountHalalas': 90750,
          'refundedHalalas': 0,
          'method': 'mada',
          'paidAt': null,
          'opensAt': null,
        },
        {
          'part': 'balance',
          'status': 'locked',
          'amountHalalas': 211750,
          'refundedHalalas': 0,
          'method': null,
          'paidAt': null,
          'opensAt': null,
        },
      ],
    },
    'payment': {
      'id': '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d',
      'method': 'mada',
      'status': 'initiated',
      'amountHalalas': 90750,
      'nextAction': redirect
          ? {
              'type': 'redirect',
              'redirectUrl': 'https://pay.example.test/session/9a8b7c6d',
              'returnUrl': 'jazla://payments/return',
            }
          : null,
      'createdAt': '2027-01-04T09:05:00.000Z',
      'occasionPart': part,
    },
  };

  for (final (part, method) in [
    (OccasionPaymentPartKind.deposit, 'mada'),
    (OccasionPaymentPartKind.full, 'card'),
    (OccasionPaymentPartKind.balance, 'mada'),
  ]) {
    test('pay ${part.code}: POST …/pay with the Idempotency-Key and {part, method, channel, locale}', () async {
      final (repo, http) = _repo((r) => payReply(part: part.code));
      await repo.pay(_id, part: part, method: method, idempotencyKey: 'k-${part.code}', locale: 'en');
      final req = http.to('/v1/customer/occasions/$_id/pay').single;
      expect(req.method, 'POST');
      expect(req.headers['Idempotency-Key'], 'k-${part.code}');
      expect(jsonBody(req), {'part': part.code, 'method': method, 'channel': 'app', 'locale': 'en'});
    });
  }

  test('pay: the reply is the detail as after it and nextAction as the PaymentAction; one key per retry', () async {
    var redirect = true;
    final (repo, http) = _repo((r) => payReply(redirect: redirect));
    final r = await repo.pay(_id, part: OccasionPaymentPartKind.deposit, idempotencyKey: 'k-1');
    expect(r.occasion.status, OccasionStatus.accepted);
    expect(r.occasion.payPending, isTrue);
    expect(r.occasion.part(OccasionPaymentPartKind.balance)!.status, OccasionPartStatus.locked);
    final next = r.next!;
    expect(
      (next.paymentId, next.method, next.amount, next.type, next.redirectUrl, next.returnUrl),
      (
        '9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d',
        'mada',
        90750,
        'redirect',
        'https://pay.example.test/session/9a8b7c6d',
        'jazla://payments/return',
      ),
    );
    // A retry of the same attempt sends the same key and body (the server answers the same payment).
    await repo.pay(_id, part: OccasionPaymentPartKind.deposit, idempotencyKey: 'k-1');
    final sent = http.to('/v1/customer/occasions/$_id/pay');
    expect([for (final q in sent) q.headers['Idempotency-Key']], ['k-1', 'k-1']);
    expect(jsonBody(sent.first), jsonBody(sent.last));
    // No locale: none is sent; no key: one is made. No nextAction: nothing opens.
    redirect = false;
    final plain = await repo.pay(_id, part: OccasionPaymentPartKind.deposit);
    expect(plain.next, isNull);
    expect(jsonBody(http.requests.last), isNot(contains('locale')));
    expect(http.requests.last.headers['Idempotency-Key'], isNotEmpty);
  });

  for (final (status, code, details) in [
    (409, 'OCCASION_ACTION_NOT_ALLOWED', {'status': 'deposit_paid', 'action': 'pay_deposit'}),
    (409, 'OCCASION_QUOTE_EXPIRED', null),
    (409, 'DAY_FULL', null),
    (422, 'PAYMENT_METHOD_NOT_AVAILABLE', null),
    (409, 'PAYMENT_IN_PROGRESS', null),
    (422, 'IDEMPOTENCY_KEY_REUSED', null),
    (404, 'NOT_FOUND', null),
    (404, 'FEATURE_DISABLED', null),
  ]) {
    test('pay: $code ($status) is an ApiError', () async {
      final (repo, _) = _repo((r) => apiError(status, code, details: details));
      final e = await _error(repo.pay(_id, part: OccasionPaymentPartKind.deposit, idempotencyKey: 'k'));
      expect(e.code, code);
      if (details != null) expect((e.details! as Map)['action'], 'pay_deposit');
    });
  }

  test('balance-cod: POST, no body; the detail scheduled with the balance in cash', () async {
    final (repo, http) = _repo(
      (r) => {
        ..._detail(status: 'scheduled', actions: ['cancel']),
        'balanceMethod': 'cod',
        'balanceStatus': 'cod',
        'paymentMethods': <String>[],
        'payments': [
          {
            'part': 'deposit',
            'status': 'paid',
            'amountHalalas': 90750,
            'refundedHalalas': 0,
            'method': 'mada',
            'paidAt': '2027-01-04T09:06:10.000Z',
            'opensAt': null,
          },
          {
            'part': 'balance',
            'status': 'cod',
            'amountHalalas': 211750,
            'refundedHalalas': 0,
            'method': 'cod',
            'paidAt': null,
            'opensAt': '2027-01-04T09:06:10.000Z',
          },
        ],
      },
    );
    final d = await repo.balanceCod(_id);
    final req = http.to('/v1/customer/occasions/$_id/balance-cod').single;
    expect(req.method, 'POST');
    expect(req.data, isNull);
    expect((d.status, d.balanceMethod), (OccasionStatus.scheduled, 'cod'));
    expect(d.part(OccasionPaymentPartKind.balance)!.status, OccasionPartStatus.cod);
    expect(d.paymentMethods, isEmpty);
    expect(d.allowedActions, [OccasionAction.cancel]);
  });

  for (final (status, code) in [
    (422, 'PAYMENT_METHOD_NOT_AVAILABLE'),
    (409, 'OCCASION_ACTION_NOT_ALLOWED'),
    (404, 'NOT_FOUND'),
    (404, 'FEATURE_DISABLED'),
  ]) {
    test('balance-cod: $code ($status) is an ApiError', () async {
      final (repo, _) = _repo((r) => apiError(status, code));
      expect((await _error(repo.balanceCod(_id))).code, code);
    });
  }

  test('a cancel after payment: parts refunded with their amounts, the refunds to card and wallet', () async {
    final (repo, _) = _repo(
      (r) => {
        ..._detail(status: 'cancelled', actions: []),
        'paidHalalas': 0,
        'balanceStatus': 'refunded',
        'refundOnCancelHalalas': null,
        'payments': [
          {
            'part': 'full',
            'status': 'refunded',
            'amountHalalas': 302500,
            'refundedHalalas': 302500,
            'method': 'card',
            'paidAt': '2027-01-04T09:06:10.000Z',
            'opensAt': null,
          },
        ],
        'refunds': [
          {
            'id': 'r1',
            'amountHalalas': 300000,
            'destination': 'original',
            'status': 'pending',
            'createdAt': '2027-01-06T10:00:00.000Z',
          },
          {
            'id': 'r2',
            'amountHalalas': 2500,
            'destination': 'wallet',
            'status': 'succeeded',
            'createdAt': '2027-01-06T10:00:00.000Z',
          },
        ],
      },
    );
    final d = await repo.cancel(_id, refundTo: 'card');
    final full = d.payments.single;
    expect(
      (full.part, full.status, full.refundedHalalas),
      (
        OccasionPaymentPartKind.full,
        OccasionPartStatus.refunded,
        302500,
      ),
    );
    expect(
      [for (final r in d.refunds) (r.amountHalalas, r.destination, r.status)],
      [
        (300000, 'original', 'pending'),
        (2500, 'wallet', 'succeeded'),
      ],
    );
    expect(d.refundOnCancelHalalas, isNull);
  });

  test('OCCASION_BALANCE_UNPAID (#122, the vendor and admin start-preparing) keeps its code as an ApiError', () async {
    final (repo, _) = _repo((r) => apiError(409, 'OCCASION_BALANCE_UNPAID'));
    expect((await _error(repo.detail(_id))).code, 'OCCASION_BALANCE_UNPAID');
  });

  test('a network failure is ApiError.network', () async {
    final (repo, _) = _repo((r) => throw DioException.connectionError(requestOptions: r, reason: 'offline'));
    expect((await _error(repo.detail(_id))).code, ApiError.network);
  });
}
