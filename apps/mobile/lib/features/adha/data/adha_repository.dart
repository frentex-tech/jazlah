import 'package:jazla_api/jazla_api.dart';

import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/adha/domain/adha.dart';
import 'package:jazlah/features/cart/data/api_cart_repository.dart' show text;
import 'package:jazlah/features/catalog/data/mock_catalog_repository.dart';
import 'package:jazlah/features/checkout/domain/fulfilment.dart';
import 'package:jazlah/features/product/data/mock_product_repository.dart';

/// The public Adha season reads (ADH-API-1 #131 §3); every entry point stays behind `adha`.
abstract interface class AdhaRepository {
  /// GET /v1/public/adha-season; null when there is none to show (NOT_FOUND or FEATURE_DISABLED): hide the UI.
  Future<AdhaSeason?> season();

  /// GET /v1/public/adha-season/days?vendorId&productId: the product page's day picker. NOT_FOUND when the season is
  /// inactive, the vendor is not active, or [productId] is not one of its visible Adha products.
  Future<AdhaVendorDays> days({required String vendorId, String? productId});
}

/// The season reads on the API (ADH-API-1 #131 §3.1, §3.2), through the generated client.
class ApiAdhaRepository implements AdhaRepository {
  ApiAdhaRepository(this._api);

  final JazlaApi _api;

  @override
  Future<AdhaSeason?> season() async {
    try {
      final s = (await _api.getPublicAdhaApi().publicGetAdhaSeason()).data!;
      return AdhaSeason(
        hijriYear: s.hijriYear,
        phase: adhaPhaseFrom(s.phase.value),
        bookingOpensAt: s.bookingOpensAt.toUtc(),
        earlyBookingEndsAt: s.earlyBookingEndsAt?.toUtc(),
        lastBookingDate: s.lastBookingDate,
        eidDate: s.eidDate,
        cancelUntilHoursBefore: s.cancelUntilHoursBefore,
        days: [
          for (final d in s.days)
            AdhaSeasonDay(
              date: d.date,
              label: text(d.label),
              hijriDay: d.hijriDay,
              methods: adhaMethodsFrom(d.methods.value),
              cookingAllowed: d.cookingAllowed,
              slots: [for (final w in d.slots) TimeWindow(w.start, w.end)],
            ),
        ],
      );
    } on Object catch (e) {
      final error = ApiError.from(e);
      // §1, §3.1: flag off or no active season; the seasonal UI hides.
      if (error.code == 'NOT_FOUND' || error.code == 'FEATURE_DISABLED') return null;
      throw error;
    }
  }

  @override
  Future<AdhaVendorDays> days({required String vendorId, String? productId}) async {
    try {
      final r = (await _api.getPublicAdhaApi().publicListAdhaVendorDays(
        vendorId: vendorId,
        productId: productId,
      )).data!;
      return AdhaVendorDays(
        vendorId: r.vendorId,
        phase: adhaPhaseFrom(r.phase.value),
        days: [
          for (final d in r.days)
            AdhaDay(
              date: d.date,
              label: text(d.label),
              hijriDay: d.hijriDay,
              methods: adhaMethodsFrom(d.methods.value),
              cookingAllowed: d.cookingAllowed,
              capacity: d.capacity,
              remaining: d.remaining,
              isAvailable: d.isAvailable,
              slots: [
                for (final s in d.slots)
                  AdhaSlot(
                    id: s.id,
                    start: s.start,
                    end: s.end,
                    capacity: s.capacity,
                    remaining: s.remaining,
                    isAvailable: s.isAvailable,
                  ),
              ],
              cuts: [
                for (final c in d.cuts)
                  AdhaCut(
                    cutId: c.cutId,
                    name: text(c.name),
                    available: c.available,
                    unavailableReason: c.unavailableReason == null ? null : text(c.unavailableReason!),
                  ),
              ],
            ),
        ],
      );
    } catch (e) {
      throw ApiError.from(e);
    }
  }
}

/// The contract's season 1448 in memory (USE_MOCKS and tests), its four days: 40 (Eid morning full, as §3.2), 12,
/// full and 40 left; Eid day refuses «مفروم ومقطّع صغير». The phase is computed from [now] as the API does (§2.3);
/// [active] false is an inactive season (null: the UI hides), and may be switched off mid-test (an admin deactivating).
class MockAdhaRepository implements AdhaRepository {
  MockAdhaRepository({DateTime Function()? now, this.active = true, this.delay = const Duration(milliseconds: 400)})
    : now = now ?? (() => demoNow);

  /// The mock's default clock: inside the early phase, so USE_MOCKS demos the open flow.
  static final demoNow = DateTime.utc(2027, 5);

  final DateTime Function() now;
  bool active;
  final Duration delay;

  /// The Adha products' vendor (the mock catalog's [MockCatalogRepository.adhaList]).
  static const String vendorId = MockCatalogRepository.adhaVendorId;

  /// Not offered on Eid day (contract §2.1: no «مفروم» on Eid day).
  static const Set<String> _eidDisallowed = {MockProductRepository.adhaMinced};

  static const _season = <String, dynamic>{
    'hijriYear': 1448,
    'bookingOpensAt': '2027-04-25T21:00:00.000Z',
    'earlyBookingEndsAt': '2027-05-05T20:59:59.000Z',
    'lastBookingDate': '2027-05-15',
    'eidDate': '2027-05-16',
    'cancelUntilHoursBefore': 48,
  };

  // (date, label ar, en, hijriDay, methods, cookingAllowed, slots (id, start, end, capacity, remaining)).
  static const _days = <(String, String, String, int, String, bool, List<(String, String, String, int, int)>)>[
    (
      '2027-05-16',
      'يوم العيد',
      'Eid day',
      10,
      'both',
      false,
      [
        ('a1b2c3d4-0000-4000-8000-000000000001', '07:00', '11:00', 60, 0),
        ('a1b2c3d4-0000-4000-8000-000000000002', '13:00', '17:00', 40, 40),
      ],
    ),
    (
      '2027-05-17',
      'أول أيام التشريق',
      '1st day of Tashreeq',
      11,
      'delivery',
      true,
      [
        ('a1b2c3d4-0000-4000-8000-000000000003', '08:00', '14:00', 40, 12),
      ],
    ),
    (
      '2027-05-18',
      'ثاني أيام التشريق',
      '2nd day of Tashreeq',
      12,
      'both',
      true,
      [
        ('a1b2c3d4-0000-4000-8000-000000000004', '08:00', '14:00', 40, 0),
      ],
    ),
    (
      '2027-05-19',
      'ثالث أيام التشريق',
      '3rd day of Tashreeq',
      13,
      'both',
      true,
      [
        ('a1b2c3d4-0000-4000-8000-000000000005', '08:00', '14:00', 40, 40),
      ],
    ),
  ];

  Future<void> _wait() async {
    if (delay > Duration.zero) await Future<void>.delayed(delay);
  }

  String get _phase => adhaPhaseAt(
    now: now(),
    bookingOpensAt: DateTime.parse(_season['bookingOpensAt'] as String),
    earlyBookingEndsAt: DateTime.parse(_season['earlyBookingEndsAt'] as String),
    lastBookingDate: _season['lastBookingDate'] as String,
  ).name;

  @override
  Future<AdhaSeason?> season() async {
    await _wait();
    if (!active) return null;
    return AdhaSeason.fromJson({
      ..._season,
      'phase': _phase,
      'days': [
        for (final (date, ar, en, hijri, methods, cooking, slots) in _days)
          {
            'date': date,
            'label': {'ar': ar, 'en': en},
            'hijriDay': hijri,
            'methods': methods,
            'cookingAllowed': cooking,
            'slots': [
              for (final (_, start, end, _, _) in slots) {'start': start, 'end': end},
            ],
          },
      ],
    });
  }

  @override
  Future<AdhaVendorDays> days({required String vendorId, String? productId}) async {
    await _wait();
    final products = [
      for (final p in MockCatalogRepository.adhaList)
        if (p.vendorId == vendorId && (productId == null || p.id == productId)) p,
    ];
    if (!active || products.isEmpty) throw const ApiError(code: 'NOT_FOUND');
    final phase = _phase;
    // The cuts the products offer, once each, in their order.
    final cuts = {
      for (final p in products)
        for (final c in MockProductRepository.detail(p).cuts) c.id: c,
    }.values;
    return AdhaVendorDays.fromJson({
      'vendorId': vendorId,
      'phase': phase,
      'days': [
        for (final (date, ar, en, hijri, methods, cooking, slots) in _days)
          {
            'date': date,
            'label': {'ar': ar, 'en': en},
            'hijriDay': hijri,
            'methods': methods,
            'cookingAllowed': cooking,
            'capacity': slots.fold<int>(0, (s, x) => s + x.$4),
            'remaining': slots.fold<int>(0, (s, x) => s + x.$5),
            'isAvailable': phase != 'closed' && slots.any((x) => x.$5 > 0),
            'slots': [
              for (final (id, start, end, capacity, remaining) in slots)
                {
                  'id': id,
                  'start': start,
                  'end': end,
                  'capacity': capacity,
                  'remaining': remaining,
                  'isAvailable': phase != 'closed' && remaining > 0,
                },
            ],
            'cuts': [
              for (final c in cuts)
                {
                  'cutId': c.id,
                  'name': {'ar': c.name.ar, 'en': c.name.en},
                  'available': hijri != 10 || !_eidDisallowed.contains(c.id),
                  'unavailableReason': hijri != 10 || !_eidDisallowed.contains(c.id)
                      ? null
                      : {'ar': 'هذا التقطيع غير متاح في هذا اليوم', 'en': 'This cut is not available on this day'},
                },
            ],
          },
      ],
    });
  }
}
