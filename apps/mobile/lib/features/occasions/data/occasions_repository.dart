import 'dart:convert';

import 'package:dio/dio.dart' show Response;
import 'package:jazla_api/jazla_api.dart' as api;

import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/checkout/data/api_order_repository.dart' show paymentActionFrom;
import 'package:jazlah/features/checkout/data/order_repository.dart' show newIdempotencyKey;
import 'package:jazlah/features/cooking/domain/cooking.dart';
import 'package:jazlah/features/occasions/domain/occasion.dart';
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/product/data/product_repository.dart' show ApiProductRepository;
import 'package:jazlah/features/product/domain/product.dart';

/// A payment step: the request as after the call, and the hosted page to open (null when nothing opens).
/// The detail as after `pay`, and the payment's `nextAction` (`{redirectUrl, returnUrl}`) when the provider's page
/// must open; null when nothing is left to do (the mock captures at once).
typedef OccasionPayResult = ({OccasionDetail occasion, PaymentAction? next});

/// Occasion requests, customer side (docs/contracts/v11-part3/occasions.md §5.1, #121/#122). Every entry point stays
/// behind the `occasions` flag. Errors are [ApiError] with the contract codes.
abstract interface class OccasionsRepository {
  /// GET /v1/public/occasions/types. An empty list is valid («لا توجد مناسبات متاحة»).
  Future<List<OccasionType>> types();

  /// GET /v1/customer/occasions/products: the animal chips, in the public product shape (with `cookOptions`).
  Future<List<ProductDetail>> products();

  /// GET /v1/customer/occasions/availability. [addressId] is required for delivery and ignored for pickup.
  Future<Availability> availability({required OccasionFulfilment fulfilment, String? addressId});

  /// POST /v1/customer/occasions/estimate: nothing is stored. Only the lines are required.
  Future<OccasionEstimate> estimate(OccasionEstimateInput input);

  /// POST /v1/customer/occasions: answers the request already `quoted` or `needs_quote`. The same
  /// [idempotencyKey] creates it once.
  Future<OccasionDetail> submit(OccasionRequestInput input, {String? idempotencyKey});

  /// GET /v1/customer/occasions, newest first.
  Future<OccasionPage> list({String? cursor});

  /// GET /v1/customer/occasions/:id.
  Future<OccasionDetail> detail(String id);

  /// POST …/:id/accept-quote. OCCASION_QUOTE_EXPIRED once the quote has expired.
  Future<OccasionDetail> acceptQuote(String id);

  /// POST …/:id/request-change {note} (1–500 characters): back to `needs_quote`.
  Future<OccasionDetail> requestChange(String id, String note);

  /// POST …/:id/cancel. [refundTo] is `card` (the default) or `wallet`; it matters only after a payment.
  Future<OccasionDetail> cancel(String id, {String? refundTo, String? reason});

  /// POST …/:id/pay {part, method, channel, locale}. Re-read [detail] after the hosted page returns.
  /// The same [idempotencyKey] replays the open attempt; a new key for the same part replaces it (#959);
  /// PAYMENT_IN_PROGRESS for another part while one is open.
  Future<OccasionPayResult> pay(
    String id, {
    required OccasionPaymentPartKind part,
    String method = PaymentMethodCode.mada,
    String? idempotencyKey,
    String? locale,
    String channel = 'app',
  });

  /// POST …/:id/balance-cod: the balance in cash at delivery or pickup, and the request `scheduled`.
  Future<OccasionDetail> balanceCod(String id);
}

/// The generated client (#121). Answers go through the DTO's `toJson` into the domain's `fromJson`, the shape the mock
/// shares, and bodies through the DTO's `fromJson`, so the generated types check every key both ways.
class ApiOccasionsRepository implements OccasionsRepository {
  ApiOccasionsRepository(api.JazlaApi client)
    : _public = client.getPublicOccasionsApi(),
      _customer = client.getCustomerOccasionsApi();

  final api.PublicOccasionsApi _public;
  final api.CustomerOccasionsApi _customer;

  Future<T> _call<T>(Future<T> Function() f) async {
    try {
      return await f();
    } on Object catch (e) {
      throw ApiError.from(e);
    }
  }

  Future<OccasionDetail> _detail(Future<Response<api.OccasionResponseDto>> f) =>
      _call(() async => OccasionDetail.fromJson((await f).data!.toJson()));

  @override
  Future<List<OccasionType>> types() => _call(
    () async => [
      for (final t in (await _public.publicListOccasionTypes()).data!.items) OccasionType.fromJson(t.toJson()),
    ],
  );

  @override
  Future<List<ProductDetail>> products() => _call(
    () async => [
      for (final p in (await _customer.customerListOccasionProducts()).data!.items) ApiProductRepository.detailFrom(p),
    ],
  );

  @override
  Future<Availability> availability({required OccasionFulfilment fulfilment, String? addressId}) => _call(
    () async => Availability.fromJson(
      (await _customer.customerGetOccasionAvailability(
        fulfilment: fulfilment == OccasionFulfilment.pickup
            ? api.OccasionFulfilment.pickup
            : api.OccasionFulfilment.delivery,
        addressId: fulfilment == OccasionFulfilment.pickup ? null : addressId,
      )).data!.toJson(),
    ),
  );

  @override
  Future<OccasionEstimate> estimate(OccasionEstimateInput input) => _call(
    () async => OccasionEstimate.fromJson(
      (await _customer.customerEstimateOccasion(
        estimateOccasionDto: api.EstimateOccasionDto.fromJson(input.toJson()),
      )).data!.toJson(),
    ),
  );

  @override
  Future<OccasionDetail> submit(OccasionRequestInput input, {String? idempotencyKey}) => _detail(
    _customer.customerCreateOccasionRequest(
      idempotencyKey: idempotencyKey ?? newIdempotencyKey(),
      createOccasionRequestDto: api.CreateOccasionRequestDto.fromJson(input.toJson()),
    ),
  );

  @override
  Future<OccasionPage> list({String? cursor}) => _call(
    () async => occasionPageFromJson((await _customer.customerListOccasionRequests(cursor: cursor)).data!.toJson()),
  );

  @override
  Future<OccasionDetail> detail(String id) => _detail(_customer.customerGetOccasionRequest(id: id));

  @override
  Future<OccasionDetail> acceptQuote(String id) => _detail(_customer.customerAcceptOccasionQuote(id: id));

  @override
  Future<OccasionDetail> requestChange(String id, String note) => _detail(
    _customer.customerRequestOccasionChange(
      id: id,
      requestOccasionChangeDto: api.RequestOccasionChangeDto(note: note.trim()),
    ),
  );

  // shortcut: a new key per call (the interface takes none), so a retry after a lost answer is a second cancel the
  // server refuses or answers as done; pass the screen's key through if a double refund ever shows up.
  @override
  Future<OccasionDetail> cancel(String id, {String? refundTo, String? reason}) => _detail(
    _customer.customerCancelOccasionRequest(
      id: id,
      idempotencyKey: newIdempotencyKey(),
      cancelOccasionRequestDto: api.CancelOccasionRequestDto.fromJson({'reason': reason, 'refundTo': refundTo}),
    ),
  );

  @override
  Future<OccasionPayResult> pay(
    String id, {
    required OccasionPaymentPartKind part,
    String method = PaymentMethodCode.mada,
    String? idempotencyKey,
    String? locale,
    String channel = 'app',
  }) => _call(() async {
    final res = (await _customer.customerPayOccasionRequest(
      id: id,
      idempotencyKey: idempotencyKey ?? newIdempotencyKey(),
      payOccasionDto: api.PayOccasionDto(
        part_: switch (part) {
          OccasionPaymentPartKind.deposit => api.OccasionPayPart.deposit,
          OccasionPaymentPartKind.full => api.OccasionPayPart.full,
          OccasionPaymentPartKind.balance => api.OccasionPayPart.balance,
        },
        // Only mada and card are online here; another value is the server's VALIDATION_FAILED.
        method: api.OccasionOnlineMethod.values.firstWhere(
          (m) => m.value == method,
          orElse: () => api.OccasionOnlineMethod.unknownDefaultOpenApi,
        ),
        channel: channel == 'web' ? api.PayOccasionDtoChannelEnum.web : api.PayOccasionDtoChannelEnum.app,
        locale: switch (locale) {
          'en' => api.PayOccasionDtoLocaleEnum.en,
          'ar' => api.PayOccasionDtoLocaleEnum.ar,
          _ => null,
        },
      ),
    )).data!;
    return (occasion: OccasionDetail.fromJson(res.occasion.toJson()), next: paymentActionFrom(res.payment));
  });

  @override
  Future<OccasionDetail> balanceCod(String id) => _detail(_customer.customerChooseOccasionCodBalance(id: id));
}

/// A public product JSON (`PublicProductResponseDto`, with #126's `cookOptions`) as the product page reads it,
/// mapped as [ApiProductRepository] maps the generated DTO.
ProductDetail occasionProductFromJson(Json d) {
  LocalizedText text(Object? j) => LocalizedText((j! as Map)['ar'] as String, (j as Map)['en'] as String);
  List<Json> list(Object? j) => [for (final e in (j as List?) ?? const []) (e as Map).cast<String, dynamic>()];
  final desc = d['description'] as Map?;
  final vendor = (d['vendor'] as Map).cast<String, dynamic>();
  return ProductDetail(
    id: d['id'] as String,
    vendorId: vendor['id'] as String,
    vendorName: vendor['name'] == null ? null : text(vendor['name']),
    name: text(d['name']),
    description: desc == null ? null : text(desc),
    fulfilment: switch (d['fulfilment']) {
      'delivery' => Fulfilment.delivery,
      'pickup' => Fulfilment.pickup,
      'both' => Fulfilment.both,
      _ => null,
    },
    images: [for (final i in list(d['images'])) ?i['url'] as String?],
    sizes: [
      for (final s in list(d['sizes']))
        ProductSize(
          id: s['id'] as String,
          grams: (s['approxWeightGrams'] as num).toInt(),
          priceHalalas: (s['priceHalalas'] as num).toInt(),
          tag: s['tag'] == null ? null : text(s['tag']),
          available: s['isAvailable'] as bool? ?? true,
        ),
    ],
    cuts: [
      for (final c in list(d['cuttings']))
        ProductOption(
          id: c['cuttingStyleId'] as String,
          name: text(c['name']),
          extraHalalas: (c['extraPriceHalalas'] as num).toInt(),
        ),
    ],
    packagings: [
      for (final p in list(d['packagings']))
        if (ApiProductRepository.packagingNames[p['packaging']] case final name?)
          ProductOption(
            id: p['packaging'] as String,
            name: name,
            extraHalalas: (p['extraPriceHalalas'] as num).toInt(),
          ),
    ],
    exclusions: [for (final e in list(d['exclusions'])) ProductOption(id: e['id'] as String, name: text(e['name']))],
    available: d['isAvailable'] as bool? ?? true,
    pointsToEarn: (d['pointsToEarn'] as num?)?.toInt(),
    defaultSizeId: d['defaultSizeId'] as String?,
    incompatible: incompatibleFrom([
      for (final i in list(d['incompatiblePairs'])) (i['cuttingStyleId'] as String, i['packaging'] as String),
    ]),
    cookOptions: [
      for (final c in list(d['cookOptions']))
        CookOption(
          dishId: c['dishId'] as String,
          name: text(c['name']),
          extraHalalas: (c['extraPriceHalalas'] as num).toInt(),
          servesPeople: (c['servesPeople'] as num?)?.toInt(),
        ),
    ],
  );
}

/// Round half up of a / b, for positive integers (VAT and the deposit, §4). Mirrors the API's round half up; used
/// only by the mock.
int halfUp(int a, int b) => (2 * a + b) ~/ (2 * b);

/// The Riyadh day (UTC+3, no DST) of [utc] plus [days], `yyyy-MM-dd`.
String _riyadhDay(DateTime utc, [int days = 0]) =>
    utc.toUtc().add(Duration(days: days, hours: 3)).toIso8601String().substring(0, 10);

class _Req {
  _Req({
    required this.id,
    required this.number,
    required this.input,
    required this.type,
    required this.estimate,
    required this.createdAt,
  });

  final String id;
  final String number;
  final OccasionRequestInput input;
  final Json type;
  final Json estimate;
  final DateTime createdAt;
  OccasionStatus status = OccasionStatus.needsQuote;
  String? reviewReason;
  String? changeRequestNote;
  DateTime? quotedAt;
  DateTime? quoteExpiresAt;
  int? depositPct;
  DateTime? depositPaidAt;
  DateTime? balancePaidAt;
  DateTime? fullPaidAt;
  DateTime? balanceDueAt;
  String? paidMethod;
  String? balancePaidMethod;
  String? balanceMethod;
  bool refunded = false;
  String? cancelledBy;
  String? cancelReason;
  String? orderId;
  String? orderNumber;
  final List<Json> timeline = [];
  final List<Json> refunds = [];

  /// The open attempt with [MockOccasionsRepository.redirectPayments]: its part, key, method and next action.
  OccasionPaymentPartKind? pendingPart;
  String? pendingKey;
  String? pendingMethod;
  PaymentAction? pendingAction;

  int get total => estimate['totalHalalas'] as int;
  bool get paidAny => depositPaidAt != null || fullPaidAt != null;
  int get deposit => halfUp(total * depositPct!, 100);
  int get balance => total - deposit;
}

/// Occasions in memory (USE_MOCKS and tests), with the contract's defaults (§9): deposit 30%, review over 5 carcasses,
/// 1,000,000 halalas or any notes, quotes valid 48 h, 20 carcasses a day, delivery fee 2,500 (Ex A), balance due
/// 1 day before. Days start 7 days from today (Riyadh); the 2nd is full and the 5th closed. Address `a4` is not
/// covered. A payment is captured at once (no hosted page), or with [redirectPayments] answers a hosted page and
/// stays `pending` until [settle].
class MockOccasionsRepository implements OccasionsRepository {
  MockOccasionsRepository({
    DateTime Function()? now,
    this.delay = const Duration(milliseconds: 400),
    this.depositPct = 30,
    this.codEnabled = true,
    this.redirectPayments = false,
    this.limit = 20,
    bool seed = true,
    int seedCount = 1,
  }) : now = now ?? DateTime.now {
    for (var i = 0; seed && i < seedCount; i++) {
      final day = _riyadhDay(this.now(), leadDays + 3);
      _create(
        OccasionRequestInput(
          typeId: aqiqahId,
          hostName: 'أبو خالد',
          guestCount: 60,
          eventDate: day,
          window: arrivalWindows[1],
          fulfilment: OccasionFulfilment.delivery,
          addressId: 'a1',
          locationNote: 'استراحة الياسمين، البوابة الشرقية',
          lines: const [
            OccasionLineInput(
              productId: naemiId,
              sizeId: '5e1f2a3b-4c5d-4e6f-8091-a2b3c4d5e6f7',
              quantity: 2,
              cuttingStyleId: 'c7d8e9f0-1a2b-4c3d-8e4f-5a6b7c8d9e0f',
              packaging: 'vacuum',
            ),
          ],
        ),
      );
    }
  }

  final DateTime Function() now;
  final Duration delay;
  final int depositPct;
  final bool codEnabled;
  final bool redirectPayments;

  /// The page size of [list] (the contract's default).
  final int limit;

  static const leadDays = 7;
  static const horizonDays = 21;
  static const deliveryFeeHalalas = 2500;
  static const reviewThresholdCarcasses = 5;
  static const reviewThresholdHalalas = 1000000;
  static const quoteValidity = Duration(hours: 48);
  static const carcassesPerDay = 20;
  static const balanceDueDaysBefore = 1;
  static const uncoveredAddressIds = {'a4'};
  static const List<ArrivalWindow> arrivalWindows = [
    (start: '08:00', end: '10:00'),
    (start: '12:00', end: '14:00'),
    (start: '17:00', end: '19:00'),
  ];

  static const aqiqahId = '5d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10';
  static const naemiId = 'a1f0c2d4-5b6e-4f70-8a91-b2c3d4e5f607';
  static const harriId = '9e0f1a2b-3c4d-4e5f-8a6b-7c8d9e0f1a2b';
  static const goatId = '2c3d4e5f-6a7b-4c8d-9e0f-1a2b3c4d5e6f';
  static const mandiId = 'dish-mandi';

  static const _types = <Json>[
    {
      'id': '6a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
      'code': 'wedding',
      'name': {'ar': 'زواج', 'en': 'Wedding'},
      'description': {'ar': 'وليمة الفرح والضيوف', 'en': 'The wedding feast'},
      'imageUrl': null,
    },
    {
      'id': aqiqahId,
      'code': 'aqiqah',
      'name': {'ar': 'عقيقة', 'en': 'Aqiqah'},
      'description': {'ar': 'ذبيحة مولود وتوزيع', 'en': 'For a newborn, to share'},
      'imageUrl': null,
    },
    {
      'id': '7b2c3d4e-5f6a-4b7c-8d9e-0f1a2b3c4d5e',
      'code': 'funeral',
      'name': {'ar': 'عزاء', 'en': 'Condolences'},
      'description': {'ar': 'وجبات أيام العزاء', 'en': 'Meals for the days of condolence'},
      'imageUrl': null,
    },
    {
      'id': '8c3d4e5f-6a7b-4c8d-9e0f-1a2b3c4d5e6f',
      'code': 'eid',
      'name': {'ar': 'عزيمة عيد', 'en': 'Eid gathering'},
      'description': {'ar': 'عزيمة عائلية أو ضيوف', 'en': 'Family or guests'},
      'imageUrl': null,
    },
    {
      'id': '9d4e5f6a-7b8c-4d9e-8f0a-2b3c4d5e6f70',
      'code': 'other',
      'name': {'ar': 'أخرى', 'en': 'Other'},
      'description': {'ar': 'وليمة عمل أو مناسبة خاصة', 'en': 'A work dinner or a private occasion'},
      'imageUrl': null,
    },
  ];

  static const Json _mandi = {
    'dishId': mandiId,
    'name': {'ar': 'مندي', 'en': 'Mandi'},
    'servesPeople': 8,
    'extraPriceHalalas': 6000,
  };
  static const Json _jazlah = {
    'id': '11111111-2222-4333-8444-555555555555',
    'name': {'ar': 'جزلة', 'en': 'Jazlah'},
  };
  static const Json _carcassCategory = {
    'id': 'c0ffee00-1111-4222-8333-444455556666',
    'name': {'ar': 'ذبائح', 'en': 'Carcasses'},
  };

  /// §5.1's Naemi lamb (with #126's mandi), Ex B's Harri and Ex C's goat.
  static const _products = <Json>[
    {
      'id': naemiId,
      'vendor': _jazlah,
      'name': {'ar': 'خروف نعيمي', 'en': 'Naemi lamb'},
      'description': {'ar': 'خروف نعيمي بلدي', 'en': 'Local Naemi lamb'},
      'category': _carcassCategory,
      'meatType': {
        'id': 'beef0000-1111-4222-8333-444455556666',
        'name': {'ar': 'غنم', 'en': 'Lamb'},
      },
      'fulfilment': 'both',
      'isAvailable': true,
      'images': [
        {'mediaId': '0d1e2f30-4152-4637-8899-aabbccddeeff', 'url': 'https://cdn.jazla-sa.com/p/naemi.jpg'},
      ],
      'sizes': [
        {
          'id': '5e1f2a3b-4c5d-4e6f-8091-a2b3c4d5e6f7',
          'approxWeightGrams': 18000,
          'priceHalalas': 140000,
          'tag': {'ar': 'وسط', 'en': 'Medium'},
          'isAvailable': true,
        },
      ],
      'defaultSizeId': '5e1f2a3b-4c5d-4e6f-8091-a2b3c4d5e6f7',
      'cuttings': [
        {
          'cuttingStyleId': 'c7d8e9f0-1a2b-4c3d-8e4f-5a6b7c8d9e0f',
          'name': {'ar': 'تقطيع ثلاجة', 'en': 'Fridge cut'},
          'extraPriceHalalas': 5000,
        },
      ],
      'packagings': [
        {'packaging': 'vacuum', 'extraPriceHalalas': 5000},
      ],
      'exclusions': <Json>[],
      'incompatiblePairs': <Json>[],
      'minPriceHalalas': 140000,
      'ratingAvg': null,
      'ratingCount': 0,
      'pointsToEarn': 1400,
      'cookOptions': [_mandi],
    },
    {
      'id': harriId,
      'vendor': _jazlah,
      'name': {'ar': 'خروف حري', 'en': 'Harri lamb'},
      'description': {'ar': 'خروف حري بلدي', 'en': 'Local Harri lamb'},
      'category': _carcassCategory,
      'fulfilment': 'both',
      'isAvailable': true,
      'images': <Json>[],
      'sizes': [
        {
          'id': '0f1a2b3c-4d5e-4f60-8172-8394a5b6c7d8',
          'approxWeightGrams': 25000,
          'priceHalalas': 135000,
          'tag': {'ar': 'كبير', 'en': 'Large'},
          'isAvailable': true,
        },
      ],
      'defaultSizeId': '0f1a2b3c-4d5e-4f60-8172-8394a5b6c7d8',
      'cuttings': [
        {
          'cuttingStyleId': '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
          'name': {'ar': 'تقطيع مناسبات', 'en': 'Occasion cut'},
          'extraPriceHalalas': 3000,
        },
      ],
      'packagings': <Json>[],
      'exclusions': <Json>[],
      'incompatiblePairs': <Json>[],
      'minPriceHalalas': 135000,
      'ratingAvg': null,
      'ratingCount': 0,
      'pointsToEarn': 1350,
      'cookOptions': <Json>[],
    },
    {
      'id': goatId,
      'vendor': _jazlah,
      'name': {'ar': 'ماعز بلدي', 'en': 'Local goat'},
      'description': {'ar': 'ماعز بلدي طازج', 'en': 'Fresh local goat'},
      'category': _carcassCategory,
      'fulfilment': 'both',
      'isAvailable': true,
      'images': <Json>[],
      'sizes': [
        {
          'id': '3d4e5f6a-7b8c-4d9e-8f0a-1b2c3d4e5f60',
          'approxWeightGrams': 15000,
          'priceHalalas': 90000,
          'tag': {'ar': 'وسط', 'en': 'Medium'},
          'isAvailable': true,
        },
      ],
      'defaultSizeId': '3d4e5f6a-7b8c-4d9e-8f0a-1b2c3d4e5f60',
      'cuttings': <Json>[],
      'packagings': <Json>[],
      'exclusions': <Json>[],
      'incompatiblePairs': <Json>[],
      'minPriceHalalas': 90000,
      'ratingAvg': null,
      'ratingCount': 0,
      'pointsToEarn': 900,
      'cookOptions': [_mandi],
    },
  ];

  static const Json _pickupPoint = {
    'name': 'جزلة · نقطة الاستلام الرئيسية',
    'address': 'الرياض، حي السلي، طريق الخرج',
    'latitude': 24.6,
    'longitude': 46.83,
  };

  /// The mock address book's texts (MockAddressRepository).
  static const _addresses = {
    'a1': ('المنزل', 'مكة المكرمة', 'حي العزيزية', 'مكة المكرمة، حي العزيزية، شارع عبدالله عريف'),
    'a2': ('العمل', 'مكة المكرمة', 'حي الشوقية', 'مكة المكرمة، حي الشوقية، طريق أم القرى'),
    'a3': ('بيت العائلة', 'الطائف', 'حي الشهداء', 'الطائف، حي الشهداء'),
  };

  final List<_Req> _reqs = [];

  /// Idempotency-Key → the request id and the body it created.
  final Map<String, (String, String)> _byKey = {};
  final Map<String, int> _held = {};
  int _seq = 1042;

  Future<void> _wait() => delay > Duration.zero ? Future<void>.delayed(delay) : Future.value();

  /// The days from the earliest one to the horizon: the 2nd is full and the 5th closed.
  List<Json> _days() => [
    for (var i = 0; i < horizonDays - leadDays; i++)
      () {
        final date = _riyadhDay(now(), leadDays + i);
        final left = i == 1 ? 0 : carcassesPerDay - (_held[date] ?? 0);
        return {
          'date': date,
          'status': i == 4 ? 'closed' : (left <= 0 ? 'full' : 'available'),
          'remaining': i == 4 ? 0 : left.clamp(0, carcassesPerDay),
        };
      }(),
  ];

  @override
  Future<List<OccasionType>> types() async {
    await _wait();
    return [for (final t in _types) OccasionType.fromJson(t)];
  }

  @override
  Future<List<ProductDetail>> products() async {
    await _wait();
    return [for (final p in _products) occasionProductFromJson(p)];
  }

  @override
  Future<Availability> availability({required OccasionFulfilment fulfilment, String? addressId}) async {
    await _wait();
    final pickup = fulfilment == OccasionFulfilment.pickup;
    if (!pickup && addressId == null) _invalid(['addressId']);
    final covered = pickup || !uncoveredAddressIds.contains(addressId);
    return Availability.fromJson({
      'covered': covered,
      'earliestDate': covered ? _riyadhDay(now(), leadDays) : null,
      'days': covered ? _days() : <Json>[],
      'arrivalWindows': [for (final w in arrivalWindows) windowToJson(w)],
      'pickupPoint': pickup ? _pickupPoint : null,
    });
  }

  Never _invalid(List<String> fields) => throw ApiError(
    code: 'VALIDATION_FAILED',
    details: [
      for (final f in fields) {'field': f, 'constraints': <String>[]},
    ],
  );

  /// Validates [input] and prices it as §4.1; the answer is the estimate JSON. An estimate checks only the fields it
  /// sends; [submit] is the whole POST body, whose required fields are checked too.
  Json _price(OccasionEstimateInput input, {OccasionRequestInput? submit}) {
    final bad = <String>[];
    final delivery = input.fulfilment != OccasionFulfilment.pickup;
    if (submit != null) {
      final host = submit.hostName.trim().length;
      if (host < 2 || host > 80) bad.add('hostName');
      if (submit.guestCount case final g? when g < 1 || g > 5000) bad.add('guestCount');
      if (!_types.any((t) => t['id'] == submit.typeId)) bad.add('typeId');
      if (delivery && input.addressId == null) bad.add('addressId');
      if ((submit.locationNote?.length ?? 0) > 300) bad.add('locationNote');
    }
    if (input.eventDate case final d? when !RegExp(r'^\d{4}-\d{2}-\d{2}$').hasMatch(d)) bad.add('eventDate');
    if (input.window case final w? when !arrivalWindows.contains(w)) bad.add('window');
    if ((input.notes?.length ?? 0) > 500) bad.add('notes');
    if (input.lines.isEmpty || input.lines.length > 10) bad.add('lines');
    for (final (i, l) in input.lines.indexed) {
      if (l.quantity < 1 || l.quantity > 100) bad.add('lines.$i.quantity');
    }
    if (bad.isNotEmpty) _invalid(bad);

    if (!delivery && input.hasCookDish) throw const ApiError(code: 'FULFILMENT_NOT_SUPPORTED');
    if (delivery && uncoveredAddressIds.contains(input.addressId)) throw const ApiError(code: 'ADDRESS_NOT_COVERED');
    // No day check without a day (§5.1 estimate).
    if (input.eventDate case final date?) {
      final days = _days();
      if (date.compareTo(days.first['date'] as String) < 0) {
        throw const ApiError(code: 'DAY_NOT_AVAILABLE', details: {'reason': 'PAST_CUTOFF'});
      }
      final day = days.where((d) => d['date'] == date).firstOrNull;
      if (day == null) throw const ApiError(code: 'DAY_NOT_AVAILABLE', details: {'reason': 'OUTSIDE_HORIZON'});
      if (day['status'] == 'closed') throw const ApiError(code: 'DAY_NOT_AVAILABLE', details: {'reason': 'CLOSED'});
      if (input.carcasses > (day['remaining'] as int)) throw const ApiError(code: 'DAY_FULL');
    }

    final lines = <Json>[];
    final breakdown = <Json>[];
    for (final (i, l) in input.lines.indexed) {
      final p = _products.where((p) => p['id'] == l.productId).firstOrNull;
      if (p == null) throw ApiError(code: 'OCCASION_PRODUCT_NOT_OFFERED', details: {'productId': l.productId});
      final product = occasionProductFromJson(p);
      final size = product.sizes.where((s) => s.id == l.sizeId).firstOrNull;
      if (size == null || !size.available) throw ApiError(code: 'SIZE_UNAVAILABLE', details: {'lineIndex': i});
      ProductOption? pick(List<ProductOption> all, String? id) =>
          id == null ? all.firstOrNull : all.where((o) => o.id == id).firstOrNull;
      final cut = pick(product.cuts, l.cuttingStyleId);
      final pack = pick(product.packagings, l.packaging);
      if ((l.cuttingStyleId != null && cut == null) || (l.packaging != null && pack == null)) {
        throw ApiError(code: 'OPTION_NOT_IN_PRODUCT', details: {'lineIndex': i});
      }
      if (!product.compatible(cut?.id, pack?.id)) {
        throw ApiError(code: 'INCOMPATIBLE_CUTTING_PACKAGING', details: {'lineIndex': i});
      }
      final cook = l.cookDishId == null ? null : product.cookOptions.where((c) => c.dishId == l.cookDishId).firstOrNull;
      if (l.cookDishId != null && cook == null) throw ApiError(code: 'COOK_OPTION_INVALID', details: {'lineIndex': i});
      final unit = size.priceHalalas + (cut?.extraHalalas ?? 0) + (pack?.extraHalalas ?? 0);
      final cookExtra = (cook?.extraHalalas ?? 0) * l.quantity;
      String name(String lang) => '${l.quantity} × ${product.name.of(lang)}';
      lines.add({
        'id': null,
        'productId': product.id,
        'name': {'ar': product.name.ar, 'en': product.name.en},
        'imageUrl': product.images.firstOrNull,
        'size': {
          'id': size.id,
          'approxWeightGrams': size.grams,
          'tag': size.tag == null ? null : {'ar': size.tag!.ar, 'en': size.tag!.en},
        },
        'cutting': cut == null
            ? null
            : {
                'id': cut.id,
                'name': {'ar': cut.name.ar, 'en': cut.name.en},
              },
        'packaging': pack?.id,
        'exclusions': [
          for (final e in product.exclusions)
            if (l.exclusionItemIds.contains(e.id))
              {
                'id': e.id,
                'name': {'ar': e.name.ar, 'en': e.name.en},
              },
        ],
        'cookDish': cook == null
            ? null
            : {
                'id': cook.dishId,
                'name': {'ar': cook.name.ar, 'en': cook.name.en},
              },
        'quantity': l.quantity,
        'estimateUnitPriceHalalas': unit,
        'unitPriceHalalas': unit,
        'cookExtraHalalas': cookExtra,
        'totalHalalas': unit * l.quantity + cookExtra,
      });
      breakdown.add({
        'kind': 'line',
        'label': {'ar': name('ar'), 'en': name('en')},
        'amountHalalas': unit * l.quantity,
      });
      if (cook != null) {
        breakdown.add({
          'kind': 'cook',
          'label': {'ar': 'طبخ ${cook.name.ar} × ${l.quantity}', 'en': '${cook.name.en} cooking × ${l.quantity}'},
          'amountHalalas': cookExtra,
        });
      }
    }
    final fee = delivery ? deliveryFeeHalalas : 0;
    if (delivery) {
      breakdown.add({
        'kind': 'delivery',
        'label': {'ar': 'التوصيل', 'en': 'Delivery'},
        'amountHalalas': fee,
      });
    }
    final total = lines.fold(0, (n, l) => n + (l['totalHalalas'] as int)) + fee;
    final vat = halfUp(total * 15, 115);
    breakdown.add({
      'kind': 'vat',
      'label': {'ar': 'شامل ضريبة القيمة المضافة 15%', 'en': 'Includes 15% VAT'},
      'amountHalalas': vat,
    });
    final deposit = halfUp(total * depositPct, 100);
    final reason = input.carcasses > reviewThresholdCarcasses
        ? OccasionReviewReason.carcasses
        : total > reviewThresholdHalalas
        ? OccasionReviewReason.amount
        : input.notes?.trim().isNotEmpty ?? false
        ? OccasionReviewReason.notes
        : null;
    return {
      'lines': lines,
      'breakdown': breakdown,
      'totalHalalas': total,
      'vatHalalas': vat,
      'depositPct': depositPct,
      'depositHalalas': deposit,
      'balanceHalalas': total - deposit,
      'needsQuote': reason != null,
      'reviewReason': reason,
    };
  }

  void _event(_Req r, String kind, String actor, [String? note]) => r.timeline.add({
    'kind': kind,
    'at': now().toUtc().toIso8601String(),
    'actor': {'type': actor, 'name': actor == 'customer' ? r.input.hostName : null},
    'note': note,
  });

  void _quote(_Req r) {
    r
      ..status = OccasionStatus.quoted
      ..quotedAt = now().toUtc()
      ..quoteExpiresAt = now().toUtc().add(quoteValidity)
      ..depositPct = depositPct;
    _event(r, 'quoted', 'system');
  }

  _Req _create(OccasionRequestInput input) {
    final estimate = _price(input.priced, submit: input);
    final r = _Req(
      id: 'oc-$_seq',
      number: 'OC-${_seq++}',
      input: input,
      type: _types.firstWhere((t) => t['id'] == input.typeId),
      estimate: estimate,
      createdAt: now().toUtc(),
    );
    _event(r, 'created', 'customer');
    r.reviewReason = estimate['reviewReason'] as String?;
    if (r.reviewReason == null) _quote(r);
    _reqs.add(r);
    return r;
  }

  /// The expiry job: a quote passes with no payment.
  void _tick(_Req r) {
    final exp = r.quoteExpiresAt;
    if ((r.status == OccasionStatus.quoted || r.status == OccasionStatus.accepted) &&
        !r.paidAny &&
        exp != null &&
        !now().isBefore(exp)) {
      r.status = OccasionStatus.expired;
      _event(r, 'expired', 'system');
    }
  }

  _Req _find(String id) {
    final r = _reqs.where((r) => r.id == id).firstOrNull;
    if (r == null) throw const ApiError(code: 'NOT_FOUND');
    _tick(r);
    return r;
  }

  List<OccasionAction> _actions(_Req r) => switch (r.status) {
    OccasionStatus.needsQuote => [OccasionAction.cancel],
    OccasionStatus.quoted => [OccasionAction.accept, OccasionAction.requestChange, OccasionAction.cancel],
    OccasionStatus.accepted => [OccasionAction.payDeposit, OccasionAction.payFull, OccasionAction.cancel],
    OccasionStatus.depositPaid => [
      OccasionAction.payBalance,
      if (codEnabled) OccasionAction.chooseCodBalance,
      OccasionAction.cancel,
    ],
    OccasionStatus.scheduled => [OccasionAction.cancel],
    OccasionStatus.expired => [OccasionAction.requestChange, OccasionAction.cancel],
    _ => [],
  };

  Never _notAllowed(_Req r, OccasionAction a) => throw ApiError(
    code: 'OCCASION_ACTION_NOT_ALLOWED',
    details: {'status': r.status.code, 'action': a.code},
  );

  int _paid(_Req r) => r.fullPaidAt != null
      ? r.total
      : (r.depositPaidAt != null ? r.deposit : 0) + (r.balancePaidAt != null ? r.balance : 0);

  List<Json> _payments(_Req r) {
    if (r.depositPct == null) return [];
    String? at(DateTime? t) => t?.toIso8601String();
    String done(DateTime? t, String otherwise) => t == null ? otherwise : (r.refunded ? 'refunded' : 'paid');
    final firstPending = r.pendingPart != null && r.pendingPart != OccasionPaymentPartKind.balance;
    Json part(String part, String status, int amount, String? method, DateTime? paidAt, [DateTime? opensAt]) => {
      'part': part,
      'status': status,
      'amountHalalas': amount,
      'refundedHalalas': status == 'refunded' ? amount : 0,
      'method': method,
      'paidAt': at(paidAt),
      'opensAt': at(opensAt),
    };
    if (r.fullPaidAt != null) return [part('full', done(r.fullPaidAt, 'paid'), r.total, r.paidMethod, r.fullPaidAt)];
    return [
      part(
        'deposit',
        firstPending ? 'pending' : done(r.depositPaidAt, r.status == OccasionStatus.accepted ? 'due' : 'locked'),
        r.deposit,
        r.paidMethod,
        r.depositPaidAt,
      ),
      part(
        'balance',
        r.balanceMethod == 'cod' && r.balancePaidAt == null
            // OCC-F5: cash not collected when the request is cancelled: nothing is due.
            ? (r.status == OccasionStatus.cancelled ? 'void' : 'cod')
            : r.pendingPart == OccasionPaymentPartKind.balance
            ? 'pending'
            : done(r.balancePaidAt, r.status == OccasionStatus.depositPaid ? 'due' : 'locked'),
        r.balance,
        r.balanceMethod == 'cod' ? 'cod' : r.balancePaidMethod,
        r.balancePaidAt,
        r.depositPaidAt,
      ),
    ];
  }

  OccasionDetail _detail(_Req r) => OccasionDetail.fromJson(_json(r));

  Json _json(_Req r) {
    final i = r.input;
    final e = r.estimate;
    final actions = _actions(r);
    final quoted = r.depositPct != null;
    final addr = _addresses[i.addressId];
    String summary(String lang) => [
      for (final l in (e['lines'] as List).cast<Json>()) '${l['quantity']} × ${(l['name'] as Map)[lang]}',
    ].join(' + ');
    return {
      'id': r.id,
      'number': r.number,
      'status': r.status.code,
      'type': {'id': r.type['id'], 'code': r.type['code'], 'name': r.type['name']},
      'summary': {'ar': summary('ar'), 'en': summary('en')},
      'hostName': i.hostName.trim(),
      'guestCount': i.guestCount,
      'carcasses': i.carcasses,
      'eventDate': i.eventDate,
      'window': windowToJson(i.window),
      'fulfilment': i.fulfilment.code,
      'address': i.fulfilment == OccasionFulfilment.pickup
          ? null
          : {
              'savedAddressId': i.addressId,
              'label': addr?.$1,
              'city': addr?.$2,
              'district': addr?.$3,
              'text': addr?.$4 ?? 'العنوان المحفوظ',
            },
      'pickupPoint': i.fulfilment == OccasionFulfilment.pickup ? _pickupPoint : null,
      'locationNote': i.locationNote,
      'notes': i.notes,
      'lines': e['lines'],
      'breakdown': e['breakdown'],
      'estimateHalalas': r.total,
      'quotedHalalas': quoted ? r.total : null,
      'totalHalalas': r.total,
      'vatHalalas': e['vatHalalas'],
      'reviewReason': r.reviewReason,
      'changeRequestNote': r.changeRequestNote,
      'quote': quoted
          ? {
              'carcassUnitHalalas': null,
              'servicesHalalas': 0,
              'deliveryHalalas': i.fulfilment == OccasionFulfilment.delivery ? deliveryFeeHalalas : 0,
              'note': null,
              'quotedAt': r.quotedAt?.toIso8601String(),
              'expiresAt': r.quoteExpiresAt?.toIso8601String(),
            }
          : null,
      'quoteExpiresAt': r.quoteExpiresAt?.toIso8601String(),
      'depositPct': r.depositPct,
      'depositHalalas': quoted ? r.deposit : null,
      'balanceHalalas': quoted ? r.balance : null,
      'balanceOpensAt': r.depositPaidAt?.toIso8601String(),
      'balanceDueAt': r.balanceDueAt?.toIso8601String(),
      'balanceMethod': r.balanceMethod,
      'payments': _payments(r),
      'paymentMethods': switch (r.status) {
        OccasionStatus.accepted => [PaymentMethodCode.mada, PaymentMethodCode.card],
        OccasionStatus.depositPaid => [
          PaymentMethodCode.mada,
          PaymentMethodCode.card,
          if (codEnabled) PaymentMethodCode.cod,
        ],
        _ => <String>[],
      },
      'refunds': r.refunds,
      'refundOnCancelHalalas': actions.contains(OccasionAction.cancel) ? _paid(r) : null,
      'allowedActions': [for (final a in actions) a.code],
      'orderId': r.orderId,
      'orderNumber': r.orderNumber,
      'cancelledBy': r.cancelledBy,
      'cancelReason': r.cancelReason,
      'timeline': r.timeline,
      'createdAt': r.createdAt.toIso8601String(),
    };
  }

  @override
  Future<OccasionEstimate> estimate(OccasionEstimateInput input) async {
    await _wait();
    return OccasionEstimate.fromJson(_price(input));
  }

  @override
  Future<OccasionDetail> submit(OccasionRequestInput input, {String? idempotencyKey}) async {
    await _wait();
    final key = idempotencyKey ?? newIdempotencyKey();
    final body = jsonEncode(input.toJson());
    if (_byKey[key] case (final id, final was)) {
      if (was != body) throw const ApiError(code: 'IDEMPOTENCY_KEY_REUSED');
      return _detail(_find(id));
    }
    final r = _create(input);
    _byKey[key] = (r.id, body);
    return _detail(r);
  }

  @override
  Future<OccasionPage> list({String? cursor}) async {
    await _wait();
    final all = _reqs.reversed.toList();
    // Keyset: the cursor is the last id shown, opaque to the app.
    final after = cursor == null ? null : utf8.decode(base64Url.decode(cursor));
    final start = after == null ? 0 : all.indexWhere((r) => r.id == after) + 1;
    final page = all.skip(start).take(limit).toList();
    final items = <OccasionSummary>[];
    for (final r in page) {
      _tick(r);
      final j = _json(r);
      items.add(
        OccasionSummary.fromJson({
          ...j,
          'nextAction': (j['allowedActions'] as List).firstOrNull,
          'hasCooking': r.input.lines.any((l) => l.cookDishId != null),
        }),
      );
    }
    final more = start + page.length < all.length;
    return (items: items, nextCursor: more ? base64Url.encode(utf8.encode(page.last.id)) : null);
  }

  @override
  Future<OccasionDetail> detail(String id) async {
    await _wait();
    return _detail(_find(id));
  }

  @override
  Future<OccasionDetail> acceptQuote(String id) async {
    await _wait();
    final r = _find(id);
    if (r.status == OccasionStatus.expired) throw const ApiError(code: 'OCCASION_QUOTE_EXPIRED');
    if (r.status != OccasionStatus.quoted) _notAllowed(r, OccasionAction.accept);
    r.status = OccasionStatus.accepted;
    _event(r, 'accepted', 'customer');
    return _detail(r);
  }

  @override
  Future<OccasionDetail> requestChange(String id, String note) async {
    await _wait();
    final r = _find(id);
    if (!_actions(r).contains(OccasionAction.requestChange)) _notAllowed(r, OccasionAction.requestChange);
    final n = note.trim();
    if (n.isEmpty || n.length > 500) _invalid(['note']);
    r
      ..status = OccasionStatus.needsQuote
      ..reviewReason = OccasionReviewReason.changeRequest
      ..changeRequestNote = n
      ..quotedAt = null
      ..quoteExpiresAt = null
      ..depositPct = null;
    _event(r, 'change_requested', 'customer', n);
    return _detail(r);
  }

  @override
  Future<OccasionDetail> cancel(String id, {String? refundTo, String? reason}) async {
    await _wait();
    final r = _find(id);
    if (!_actions(r).contains(OccasionAction.cancel)) _notAllowed(r, OccasionAction.cancel);
    if (r.paidAny) {
      final wallet = refundTo == 'wallet';
      r.refunds.add({
        'id': 'rf-${r.id}',
        'amountHalalas': _paid(r),
        'destination': wallet ? 'wallet' : 'original',
        'status': wallet ? 'succeeded' : 'pending',
        'createdAt': now().toUtc().toIso8601String(),
      });
      r.refunded = true;
      _held.update(r.input.eventDate, (n) => n - r.input.carcasses, ifAbsent: () => 0);
    }
    r
      ..status = OccasionStatus.cancelled
      ..cancelledBy = 'customer'
      ..cancelReason = reason;
    _event(r, 'cancelled', 'customer', reason);
    return _detail(r);
  }

  @override
  Future<OccasionPayResult> pay(
    String id, {
    required OccasionPaymentPartKind part,
    String method = PaymentMethodCode.mada,
    String? idempotencyKey,
    String? locale,
    String channel = 'app',
  }) async {
    await _wait();
    final r = _find(id);
    if (r.pendingPart != null) {
      if (idempotencyKey != null && idempotencyKey == r.pendingKey) {
        return (occasion: _detail(r), next: r.pendingAction);
      }
      // #959: a new pay of the same part replaces the unpaid attempt (its page was closed); another part waits.
      if (part != r.pendingPart) throw const ApiError(code: 'PAYMENT_IN_PROGRESS');
      r
        ..pendingPart = null
        ..pendingKey = null
        ..pendingMethod = null
        ..pendingAction = null;
    }
    final action = switch (part) {
      OccasionPaymentPartKind.deposit => OccasionAction.payDeposit,
      OccasionPaymentPartKind.full => OccasionAction.payFull,
      OccasionPaymentPartKind.balance => OccasionAction.payBalance,
    };
    final first = part != OccasionPaymentPartKind.balance;
    if (first && r.status == OccasionStatus.expired) throw const ApiError(code: 'OCCASION_QUOTE_EXPIRED');
    if (!_actions(r).contains(action)) _notAllowed(r, action);
    if (method != PaymentMethodCode.mada && method != PaymentMethodCode.card) {
      throw const ApiError(code: 'PAYMENT_METHOD_NOT_AVAILABLE');
    }
    if (first && r.orderId == null) {
      final day = _days().where((d) => d['date'] == r.input.eventDate).firstOrNull;
      if (day == null || (day['remaining'] as int) < r.input.carcasses) throw const ApiError(code: 'DAY_FULL');
      _held.update(r.input.eventDate, (n) => n + r.input.carcasses, ifAbsent: () => r.input.carcasses);
      r
        ..orderId = 'o-${r.id}'
        ..orderNumber = 'JZ-${_riyadhDay(now()).substring(2).replaceAll('-', '')}-${r.number.substring(3)}';
    }
    if (redirectPayments) {
      final amount = switch (part) {
        OccasionPaymentPartKind.deposit => r.deposit,
        OccasionPaymentPartKind.full => r.total,
        OccasionPaymentPartKind.balance => r.balance,
      };
      r
        ..pendingPart = part
        ..pendingKey = idempotencyKey
        ..pendingMethod = method
        ..pendingAction = PaymentAction(
          paymentId: 'pay-${r.id}-${part.code}',
          method: method,
          amount: amount,
          redirectUrl: 'https://pay.example.test/session/${r.id}-${part.code}',
          returnUrl: 'jazla://payments/return',
        );
      return (occasion: _detail(r), next: r.pendingAction);
    }
    _capture(r, part, method);
    return (occasion: _detail(r), next: null);
  }

  /// With [redirectPayments]: the provider's webhook for the open attempt, captured ([paid]) or failed.
  void settle(String id, {bool paid = true}) {
    final r = _find(id);
    final part = r.pendingPart;
    if (part == null) return;
    final method = r.pendingMethod!;
    r
      ..pendingPart = null
      ..pendingKey = null
      ..pendingMethod = null
      ..pendingAction = null;
    if (paid) _capture(r, part, method);
  }

  void _capture(_Req r, OccasionPaymentPartKind part, String method) {
    final at = now().toUtc();
    if (part != OccasionPaymentPartKind.balance) r.paidMethod = method;
    switch (part) {
      case OccasionPaymentPartKind.full:
        r
          ..fullPaidAt = at
          ..status = OccasionStatus.scheduled;
        _event(r, 'paid_full', 'system');
      case OccasionPaymentPartKind.deposit:
        r.depositPaidAt = at;
        final d = DateTime.parse(r.input.eventDate);
        final due = DateTime.utc(d.year, d.month, d.day - balanceDueDaysBefore).subtract(const Duration(hours: 3));
        r
          ..balanceDueAt = due.isBefore(at) ? at : due
          ..status = r.balance == 0 ? OccasionStatus.scheduled : OccasionStatus.depositPaid;
        _event(r, 'deposit_paid', 'system');
      case OccasionPaymentPartKind.balance:
        r
          ..balancePaidAt = at
          ..balancePaidMethod = method
          ..balanceMethod = 'online'
          ..status = OccasionStatus.scheduled;
        _event(r, 'balance_paid', 'system');
    }
  }

  @override
  Future<OccasionDetail> balanceCod(String id) async {
    await _wait();
    final r = _find(id);
    if (!codEnabled && r.status == OccasionStatus.depositPaid) {
      throw const ApiError(code: 'PAYMENT_METHOD_NOT_AVAILABLE');
    }
    if (!_actions(r).contains(OccasionAction.chooseCodBalance)) _notAllowed(r, OccasionAction.chooseCodBalance);
    r
      ..balanceMethod = 'cod'
      ..status = OccasionStatus.scheduled;
    _event(r, 'balance_cod', 'customer');
    return _detail(r);
  }
}
