import 'package:jazla_api/jazla_api.dart' as api;
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/animals/domain/animal.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/checkout/data/api_checkout_repository.dart' show checkoutDaysFrom;
import 'package:jazlah/features/checkout/data/api_order_repository.dart' show paymentActionFrom, placedFrom;
import 'package:jazlah/features/checkout/domain/fulfilment.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/product/domain/product.dart' show Fulfilment;

/// The animal as after the call, and the hosted page to open (null: nothing left to pay here).
typedef AnimalPayResult = ({Animal animal, PaymentAction? next});

/// The customer's reserved animals (animals.md §4.2–4.4, #167), behind the `visits` flag. Errors are [ApiError] with
/// the contract codes.
abstract interface class AnimalsRepository {
  Future<CatalogPage<Animal>> list({String? cursor});

  Future<Animal> get(String id);

  /// The same [idempotencyKey] resumes the open attempt; a new one replaces it.
  Future<AnimalPayResult> payDeposit(
    String id, {
    required String method,
    required String idempotencyKey,
    required String locale,
  });

  /// A paid deposit is not refunded.
  Future<Animal> cancel(String id);

  /// Readable before the deposit too. [addressId] is required for delivery.
  Future<List<CheckoutDay>> days(String id, {required Fulfilment method, String? addressId});

  Future<AnimalOptions> options(String id);

  /// Creates nothing and takes no capacity.
  Future<AnimalQuote> quote(String id, AnimalSchedule choice);

  /// Creates the order of the remaining amount, answered like a placed order.
  Future<PlacedOrder> schedule(
    String id,
    AnimalSchedule choice, {
    required String paymentMethod,
    required int walletAmount,
    required String idempotencyKey,
    required String locale,
  });

  Future<Animal> linkOccasion(String id, String occasionRequestId);
}

/// The generated client (#167). As the occasions: answers go through the DTO's `toJson` into the domain's `fromJson`, the
/// shape the mock shares, and bodies through the DTO's `fromJson`, so the generated types check every key.
class ApiAnimalsRepository implements AnimalsRepository {
  ApiAnimalsRepository(api.JazlaApi client) : _api = client.getCustomerAnimalsApi();

  final api.CustomerAnimalsApi _api;

  Future<T> _call<T>(Future<T> Function() f) async {
    try {
      return await f();
    } on Object catch (e) {
      throw ApiError.from(e);
    }
  }

  @override
  Future<CatalogPage<Animal>> list({String? cursor}) => _call(() async {
    final page = (await _api.customerListReservedAnimals(cursor: cursor)).data!;
    return CatalogPage([for (final a in page.items) Animal.fromJson(a.toJson())], page.nextCursor);
  });

  @override
  Future<Animal> get(String id) =>
      _call(() async => Animal.fromJson((await _api.customerGetReservedAnimal(id: id)).data!.toJson()));

  @override
  Future<AnimalPayResult> payDeposit(
    String id, {
    required String method,
    required String idempotencyKey,
    required String locale,
  }) => _call(() async {
    final res = (await _api.customerPayAnimalDeposit(
      id: id,
      idempotencyKey: idempotencyKey,
      payAnimalDepositDto: api.PayAnimalDepositDto.fromJson({'method': method, 'channel': 'app', 'locale': locale}),
    )).data!;
    return (animal: Animal.fromJson(res.animal.toJson()), next: paymentActionFrom(res.payment));
  });

  @override
  Future<Animal> cancel(String id) =>
      _call(() async => Animal.fromJson((await _api.customerCancelReservedAnimal(id: id)).data!.toJson()));

  @override
  Future<List<CheckoutDay>> days(String id, {required Fulfilment method, String? addressId}) => _call(
    () async => checkoutDaysFrom(
      (await _api.customerListAnimalDays(
        id: id,
        method: method == Fulfilment.pickup ? api.FulfilmentMethod.pickup : api.FulfilmentMethod.delivery,
        deliveryAddressId: addressId,
      )).data!,
    ),
  );

  @override
  Future<AnimalOptions> options(String id) =>
      _call(() async => AnimalOptions.fromJson((await _api.customerGetAnimalOptions(id: id)).data!.toJson()));

  @override
  Future<AnimalQuote> quote(String id, AnimalSchedule choice) => _call(
    () async => AnimalQuote.fromJson(
      (await _api.customerQuoteAnimalOrder(
        id: id,
        animalQuoteRequestDto: api.AnimalQuoteRequestDto.fromJson(choice.toJson()),
      )).data!.toJson(),
    ),
  );

  @override
  Future<PlacedOrder> schedule(
    String id,
    AnimalSchedule choice, {
    required String paymentMethod,
    required int walletAmount,
    required String idempotencyKey,
    required String locale,
  }) => _call(
    () async => placedFrom(
      (await _api.customerScheduleAnimal(
        id: id,
        idempotencyKey: idempotencyKey,
        scheduleAnimalDto: api.ScheduleAnimalDto.fromJson({
          ...choice.toJson(),
          'paymentMethod': paymentMethod,
          // With wallet only the whole total is taken: the part is left out.
          if (walletAmount > 0 && paymentMethod != PaymentMethodCode.wallet) 'walletAmountHalalas': walletAmount,
          'channel': 'app',
          'locale': locale,
        }),
      )).data!,
    ),
  );

  @override
  Future<Animal> linkOccasion(String id, String occasionRequestId) => _call(
    () async => Animal.fromJson(
      (await _api.customerLinkAnimalOccasion(
        id: id,
        linkAnimalOccasionDto: api.LinkAnimalOccasionDto(occasionRequestId: occasionRequestId),
      )).data!.toJson(),
    ),
  );
}

/// USE_MOCKS and tests: the contract's JSON in memory, with its status rules. A payment settles at once, or with
/// [redirect] opens a hosted page and stays pending until [settle].
class MockAnimalsRepository implements AnimalsRepository {
  MockAnimalsRepository({
    this._now = DateTime.now,
    this.delay = const Duration(milliseconds: 300),
    this.redirect = false,
  }) {
    animals = [
      _seed('a1', '0142', 'خروف نعيمي', 'Naimi lamb', 48, 9, 135000, 27000, status: 'deposit_paid', credit: 5000),
      _seed('a2', '0027', 'حاشي صغير', 'Young camel', 210, 14, 950000, 190000),
      _seed('a3', '0088', 'خروف حري', 'Harri lamb', 55, 11, 165000, 33000, status: 'scheduled'),
    ];
  }

  final DateTime Function() _now;
  final Duration delay;
  final bool redirect;

  /// The animals as the contract's JSON; tests change them in place.
  late final List<Json> animals;

  /// Set to make every call fail with it (tests).
  ApiError? failWith;

  static const _delivery = 2500;
  static const _vacuum = 1500;

  String _day(int days) => _now().toUtc().add(Duration(hours: 3, days: days)).toIso8601String().substring(0, 10);

  Json _seed(
    String id,
    String tag,
    String ar,
    String en,
    num weight,
    int age,
    int price,
    int deposit, {
    String status = 'reserved',
    int credit = 0,
  }) {
    final paid = status != 'reserved';
    return {
      'id': id,
      'status': status,
      'vendor': {'id': 'v1', 'nameAr': 'مزرعة الخير', 'nameEn': 'Al Khair Farm', 'isPlatform': true},
      'product': {'id': 'p1', 'nameAr': ar, 'nameEn': en, 'imageUrl': null},
      'tagNumber': tag,
      'weightKg': weight,
      'ageMonths': age,
      'photo': null,
      'agreedPriceHalalas': price,
      'depositHalalas': deposit,
      'visitFeeCreditHalalas': credit,
      'remainingBeforeFeesHalalas': price - deposit - credit,
      'depositDueAt': _now().toUtc().add(const Duration(hours: 48)).toIso8601String(),
      'depositPaidAt': paid ? _now().toUtc().toIso8601String() : null,
      'paymentPending': false,
      'refundStatus': null,
      'order': status == 'scheduled' ? _order('o-$id', _day(3)) : null,
      'occasionRequestId': null,
      'cancelReason': null,
      'cancelNote': null,
    };
  }

  Json _order(String id, String date) => {
    'id': id,
    'number': 'JZ-261228-0088',
    'status': 'new',
    'fulfilmentDate': date,
    'expiresAt': null,
  };

  Json _paymentMethods(int total, {bool apple = false}) => {
    'items': [
      for (final m in ['mada', 'card', if (apple) 'applepay']) {'method': m, 'isAvailable': true, 'reason': null},
      {'method': 'wallet', 'isAvailable': total <= 12000, 'reason': total <= 12000 ? null : 'INSUFFICIENT_BALANCE'},
    ],
    'walletBalanceHalalas': 12000,
    'totalHalalas': total,
  };

  Future<Json> _find(String id) async {
    await _call();
    return animals.where((a) => a['id'] == id).firstOrNull ?? (throw const ApiError(code: 'NOT_FOUND'));
  }

  Future<void> _call() async {
    if (delay > Duration.zero) await Future<void>.delayed(delay);
    if (failWith case final e?) throw e;
  }

  void _allow(Json a, Set<String> statuses) {
    if (!statuses.contains(a['status'])) {
      throw ApiError(code: AnimalError.statusConflict, details: {'status': a['status']});
    }
  }

  Animal _view(Json a) => Animal.fromJson({
    ...a,
    'paymentMethods': a['status'] == 'reserved' ? _paymentMethods(a['depositHalalas'] as int) : null,
    'allowedActions': switch (a['status']) {
      'reserved' => ['pay_deposit', 'cancel'],
      'deposit_paid' => ['schedule', 'link_occasion', 'cancel'],
      _ => <String>[],
    },
  });

  /// The provider's answer to an open deposit payment.
  void settle(String id, {bool paid = true}) {
    final a = animals.firstWhere((a) => a['id'] == id)..['paymentPending'] = false;
    if (paid) {
      a
        ..['status'] = 'deposit_paid'
        ..['depositPaidAt'] = _now().toUtc().toIso8601String();
    }
  }

  @override
  Future<CatalogPage<Animal>> list({String? cursor}) async {
    await _call();
    return CatalogPage([for (final a in animals) _view(a)], null);
  }

  @override
  Future<Animal> get(String id) async => _view(await _find(id));

  @override
  Future<AnimalPayResult> payDeposit(
    String id, {
    required String method,
    required String idempotencyKey,
    required String locale,
  }) async {
    final a = await _find(id);
    _allow(a, {'reserved'});
    if (!redirect) {
      settle(id);
      return (animal: _view(a), next: null);
    }
    a['paymentPending'] = true;
    return (
      animal: _view(a),
      next: PaymentAction(
        paymentId: 'pay-$idempotencyKey',
        method: method,
        amount: a['depositHalalas'] as int,
        redirectUrl: 'https://pay.test/$id',
        returnUrl: 'https://api.test/return/animal/$id',
      ),
    );
  }

  @override
  Future<Animal> cancel(String id) async {
    final a = await _find(id);
    _allow(a, {'reserved', 'deposit_paid'});
    a
      ..['status'] = 'cancelled'
      ..['cancelReason'] = 'customer_cancelled'
      ..['paymentPending'] = false;
    return _view(a);
  }

  /// Seven days from tomorrow: the 2nd is full and the 5th closed.
  @override
  Future<List<CheckoutDay>> days(String id, {required Fulfilment method, String? addressId}) async {
    _allow(await _find(id), {'reserved', 'deposit_paid'});
    return checkoutDaysFrom(
      api.CheckoutDayListResponseDto.fromJson({
        'items': [
          for (var i = 1; i <= 7; i++)
            {
              'date': _day(i),
              'isAvailable': i != 2 && i != 5,
              'reason': i == 2
                  ? 'FULL'
                  : i == 5
                  ? 'CLOSED'
                  : null,
              'window': {'start': '16:00', 'end': '21:00'},
              'label': null,
              'hijriDay': null,
              'slots': <Json>[],
            },
        ],
      }),
    );
  }

  @override
  Future<AnimalOptions> options(String id) async {
    _allow(await _find(id), {'deposit_paid'});
    return AnimalOptions.fromJson(const {
      'cuttingStyles': [
        {'id': 'c1', 'nameAr': 'مفطّح', 'nameEn': 'Mafatah', 'isDefault': true},
        {'id': 'c2', 'nameAr': 'أرباع', 'nameEn': 'Quarters', 'isDefault': false},
      ],
      'packagings': [
        {'packaging': 'bags', 'nameAr': 'أكياس', 'nameEn': 'Bags', 'priceHalalas': 0, 'isDefault': true},
        {
          'packaging': 'vacuum',
          'nameAr': 'تفريغ هواء',
          'nameEn': 'Vacuum',
          'priceHalalas': _vacuum,
          'isDefault': false,
        },
      ],
      'exclusionItems': [
        {'id': 'e1', 'nameAr': 'بدون رأس', 'nameEn': 'No head'},
        {'id': 'e2', 'nameAr': 'بدون كرش', 'nameEn': 'No tripe'},
      ],
      'fulfilmentMethods': ['delivery', 'pickup'],
      'pickupPoint': {
        'name': {'ar': 'مزرعة الخير', 'en': 'Al Khair Farm'},
        'address': {'ar': 'طريق الخرج، الرياض', 'en': 'Al Kharj Road, Riyadh'},
        'location': {'latitude': 24.48, 'longitude': 46.98},
        'phone': '+966550000000',
        'hours': null,
      },
    });
  }

  @override
  Future<AnimalQuote> quote(String id, AnimalSchedule choice) async {
    final a = await _find(id);
    _allow(a, {'deposit_paid'});
    final packaging = choice.packaging == 'vacuum' ? _vacuum : 0;
    final delivery = choice.method == Fulfilment.delivery ? _delivery : 0;
    final sale = (a['agreedPriceHalalas'] as int) + packaging + delivery;
    final total = (a['remainingBeforeFeesHalalas'] as int) + packaging + delivery;
    return AnimalQuote.fromJson({
      'agreedPriceHalalas': a['agreedPriceHalalas'],
      'packagingHalalas': packaging,
      'deliveryFeeHalalas': delivery,
      'depositHalalas': a['depositHalalas'],
      'visitFeeCreditHalalas': a['visitFeeCreditHalalas'],
      'totalHalalas': total,
      'vatHalalas': (2 * sale * 15 + 115) ~/ 230,
      'isAvailable': true,
      'reason': null,
      'paymentMethods': _paymentMethods(total, apple: true),
    });
  }

  // shortcut: the order is made paid and lives here only, so the mock order screens do not know it; add it to
  // MockOrderRepository if a demo ever needs to track it.
  @override
  Future<PlacedOrder> schedule(
    String id,
    AnimalSchedule choice, {
    required String paymentMethod,
    required int walletAmount,
    required String idempotencyKey,
    required String locale,
  }) async {
    final q = await quote(id, choice);
    final a = await _find(id);
    a
      ..['status'] = 'scheduled'
      ..['order'] = _order('o-$id', choice.date);
    final animal = _view(a);
    return PlacedOrder(
      order: Order(
        id: animal.order!.id,
        number: animal.order!.number,
        status: OrderStatus.created,
        vendorId: 'v1',
        vendorName: animal.vendorName,
        fulfilment: choice.method,
        deliveryDate: choice.date,
        subtotal: q.agreedPrice + q.packaging,
        discount: 0,
        deliveryFee: q.deliveryFee,
        deposit: q.deposit,
        visitFeeCredit: q.credit,
        reservedAnimalId: id,
        total: q.total,
        vatAmount: q.vat,
        paymentMethod: paymentMethod,
        walletAmount: walletAmount,
        items: const [],
        createdAt: _now().toUtc(),
      ),
    );
  }

  @override
  Future<Animal> linkOccasion(String id, String occasionRequestId) async {
    final a = await _find(id);
    _allow(a, {'deposit_paid'});
    a
      ..['status'] = 'linked_occasion'
      ..['occasionRequestId'] = occasionRequestId;
    return _view(a);
  }
}
