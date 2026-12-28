/// The customer's reserved animals (docs/contracts/v11-part5/animals.md §3), read from the contract JSON so the mock
/// and the API share one shape. Money is integer halalas, VAT included; timestamps are UTC, days Riyadh `yyyy-MM-dd`.
library;

import 'package:flutter/foundation.dart';
import 'package:jazla_api/jazla_api.dart' show PaymentMethodListResponseDto, PickupPointResponseDto;
import 'package:jazlah/features/cart/data/api_cart_repository.dart' show pickupFrom;
import 'package:jazlah/features/cart/domain/cart.dart' show PickupInfo;
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/payment/data/api_payment_repository.dart' show paymentMethodsFrom;
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/product/domain/product.dart' show Fulfilment, ProductOption;

typedef Json = Map<String, dynamic>;

LocalizedText _name(Json j) => LocalizedText(j['nameAr'] as String, j['nameEn'] as String);
Json _map(Object? j) => (j! as Map).cast<String, dynamic>();
List<Json> _list(Object? j) => [for (final e in j! as List) _map(e)];
DateTime? _time(Object? j) => j == null ? null : DateTime.parse(j as String).toUtc();
PaymentMethods? _methods(Object? j, {required bool split}) =>
    j == null ? null : paymentMethodsFrom(PaymentMethodListResponseDto.fromJson(_map(j)), split: split);

/// §2.1. [unknown] is a status this app does not know: it offers nothing.
enum AnimalStatus {
  reserved('reserved'),
  depositPaid('deposit_paid'),
  scheduled('scheduled'),
  linkedOccasion('linked_occasion'),
  slaughtered('slaughtered'),
  cancelled('cancelled'),
  unknown('');

  const AnimalStatus(this.code);

  final String code;
}

/// §2.2: what the server says the customer may do now.
enum AnimalAction {
  payDeposit('pay_deposit'),
  schedule('schedule'),
  linkOccasion('link_occasion'),
  cancel('cancel');

  const AnimalAction(this.code);

  final String code;
}

/// Refusals of the animal routes (§8).
abstract final class AnimalError {
  static const statusConflict = 'ANIMAL_STATUS_CONFLICT';
  static const depositExpired = 'ANIMAL_DEPOSIT_EXPIRED';
  static const notLinkable = 'ANIMAL_NOT_LINKABLE';
}

/// The scheduled order in short; [expiresAt] only while it waits for its payment.
@immutable
class AnimalOrder {
  const AnimalOrder({
    required this.id,
    required this.number,
    required this.status,
    required this.fulfilmentDate,
    this.expiresAt,
  });

  factory AnimalOrder.fromJson(Json j) => AnimalOrder(
    id: j['id'] as String,
    number: j['number'] as String,
    status: j['status'] as String,
    fulfilmentDate: j['fulfilmentDate'] as String,
    expiresAt: _time(j['expiresAt']),
  );

  final String id;
  final String number;

  /// One of `OrderStatus`.
  final String status;
  final String fulfilmentDate;
  final DateTime? expiresAt;
}

@immutable
class Animal {
  const Animal({
    required this.id,
    required this.status,
    required this.name,
    required this.vendorName,
    required this.tagNumber,
    required this.agreedPrice,
    required this.deposit,
    required this.credit,
    required this.remaining,
    required this.paymentPending,
    required this.actions,
    this.weightKg,
    this.ageMonths,
    this.imageUrl,
    this.depositDueAt,
    this.depositPaidAt,
    this.depositMethods,
    this.refundStatus,
    this.order,
    this.occasionRequestId,
    this.cancelReason,
    this.cancelNote,
  });

  factory Animal.fromJson(Json j) {
    final product = _map(j['product']);
    final actions = (j['allowedActions'] as List).cast<String>();
    return Animal(
      id: j['id'] as String,
      status: AnimalStatus.values.firstWhere((s) => s.code == j['status'], orElse: () => AnimalStatus.unknown),
      name: _name(product),
      vendorName: _name(_map(j['vendor'])),
      tagNumber: j['tagNumber'] as String,
      weightKg: j['weightKg'] as num?,
      ageMonths: (j['ageMonths'] as num?)?.toInt(),
      imageUrl: (j['photo'] as Map?)?['url'] as String? ?? product['imageUrl'] as String?,
      agreedPrice: j['agreedPriceHalalas'] as int,
      deposit: j['depositHalalas'] as int,
      credit: j['visitFeeCreditHalalas'] as int,
      remaining: j['remainingBeforeFeesHalalas'] as int,
      depositDueAt: _time(j['depositDueAt']),
      depositPaidAt: _time(j['depositPaidAt']),
      depositMethods: _methods(j['paymentMethods'], split: false),
      paymentPending: j['paymentPending'] as bool,
      refundStatus: j['refundStatus'] as String?,
      order: j['order'] == null ? null : AnimalOrder.fromJson(_map(j['order'])),
      occasionRequestId: j['occasionRequestId'] as String?,
      cancelReason: j['cancelReason'] as String?,
      cancelNote: j['cancelNote'] as String?,
      actions: {
        for (final a in AnimalAction.values)
          if (actions.contains(a.code)) a,
      },
    );
  }

  final String id;
  final AnimalStatus status;

  /// The product's name; shown with [tagNumber].
  final LocalizedText name;
  final LocalizedText vendorName;
  final String tagNumber;

  /// Null when the seller did not enter them.
  final num? weightKg;
  final int? ageMonths;

  /// The animal's own photo (a link that lives 15 minutes: re-read the animal for a new one), else the product's.
  final String? imageUrl;
  final int agreedPrice;
  final int deposit;

  /// The visit fee taken off the price, once; 0 for none.
  final int credit;

  /// Agreed − deposit − credit; packaging and delivery come on top.
  final int remaining;
  final DateTime? depositDueAt;
  final DateTime? depositPaidAt;

  /// The deposit's methods while `reserved`; null afterwards.
  final PaymentMethods? depositMethods;

  /// A card payment is open at the provider.
  final bool paymentPending;

  /// `pending` or `refunded` after the seller cancelled a paid deposit.
  final String? refundStatus;
  final AnimalOrder? order;
  final String? occasionRequestId;
  final String? cancelReason;
  final String? cancelNote;
  final Set<AnimalAction> actions;
}

/// `GET …/:id/options` (§4.3).
@immutable
class AnimalOptions {
  const AnimalOptions({
    required this.cuts,
    required this.packagings,
    required this.exclusions,
    required this.methods,
    this.defaultCutId,
    this.defaultPackaging,
    this.pickup,
  });

  factory AnimalOptions.fromJson(Json j) {
    final cuts = _list(j['cuttingStyles']);
    final packagings = _list(j['packagings']);
    final methods = (j['fulfilmentMethods'] as List).cast<String>();
    return AnimalOptions(
      cuts: [for (final c in cuts) ProductOption(id: c['id'] as String, name: _name(c))],
      packagings: [
        for (final p in packagings)
          ProductOption(id: p['packaging'] as String, name: _name(p), extraHalalas: p['priceHalalas'] as int),
      ],
      exclusions: [
        for (final e in _list(j['exclusionItems'])) ProductOption(id: e['id'] as String, name: _name(e)),
      ],
      methods: [
        for (final m in const [Fulfilment.delivery, Fulfilment.pickup])
          if (methods.contains(m.name)) m,
      ],
      defaultCutId: cuts.where((c) => c['isDefault'] == true).firstOrNull?['id'] as String?,
      defaultPackaging: packagings.where((p) => p['isDefault'] == true).firstOrNull?['packaging'] as String?,
      pickup: j['pickupPoint'] == null ? null : pickupFrom(PickupPointResponseDto.fromJson(_map(j['pickupPoint']))),
    );
  }

  final List<ProductOption> cuts;
  final List<ProductOption> packagings;
  final List<ProductOption> exclusions;
  final List<Fulfilment> methods;
  final String? defaultCutId;
  final String? defaultPackaging;
  final PickupInfo? pickup;
}

/// The body of `quote` and `schedule`. Equal choices are equal, so it keys the quote and the idempotency key.
@immutable
class AnimalSchedule {
  const AnimalSchedule({
    required this.method,
    required this.date,
    this.addressId,
    this.cutId,
    this.packaging,
    this.exclusionIds = const [],
    this.notes = '',
  });

  final Fulfilment method;
  final String date;
  final String? addressId;
  final String? cutId;
  final String? packaging;

  /// Sorted, so the order of the taps does not matter.
  final List<String> exclusionIds;
  final String notes;

  Json toJson() => {
    'fulfilment': {'method': method.name, 'addressId': ?addressId, 'date': date},
    'cuttingStyleId': cutId,
    'packaging': packaging,
    'exclusionItemIds': exclusionIds,
    'notes': notes.trim().isEmpty ? null : notes.trim(),
  };

  @override
  bool operator ==(Object other) =>
      other is AnimalSchedule &&
      other.method == method &&
      other.date == date &&
      other.addressId == addressId &&
      other.cutId == cutId &&
      other.packaging == packaging &&
      listEquals(other.exclusionIds, exclusionIds) &&
      other.notes == notes;

  @override
  int get hashCode => Object.hash(method, date, addressId, cutId, packaging, Object.hashAll(exclusionIds), notes);
}

/// What is left to pay for a choice (§4.3 `quote`).
@immutable
class AnimalQuote {
  const AnimalQuote({
    required this.agreedPrice,
    required this.packaging,
    required this.deliveryFee,
    required this.deposit,
    required this.credit,
    required this.total,
    required this.vat,
    required this.available,
    required this.methods,
    this.reason,
  });

  factory AnimalQuote.fromJson(Json j) => AnimalQuote(
    agreedPrice: j['agreedPriceHalalas'] as int,
    packaging: j['packagingHalalas'] as int,
    deliveryFee: j['deliveryFeeHalalas'] as int,
    deposit: j['depositHalalas'] as int,
    credit: j['visitFeeCreditHalalas'] as int,
    total: j['totalHalalas'] as int,
    vat: j['vatHalalas'] as int,
    available: j['isAvailable'] as bool,
    reason: j['reason'] as String?,
    methods: _methods(j['paymentMethods'], split: true)!,
  );

  final int agreedPrice;
  final int packaging;
  final int deliveryFee;
  final int deposit;
  final int credit;
  final int total;
  final int vat;

  /// Whether the day can still be taken; [reason] is a `DayReason` otherwise.
  final bool available;
  final String? reason;
  final PaymentMethods methods;
}
