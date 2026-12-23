import 'dart:convert';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/adha/data/adha_repository.dart';
import 'package:jazlah/features/adha/domain/adha.dart';
import 'package:jazlah/features/adha/presentation/adha_providers.dart';
import 'package:jazlah/features/catalog/data/mock_catalog_repository.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/catalog/presentation/catalog_providers.dart';
import 'package:jazlah/features/product/data/mock_product_repository.dart';
import 'package:jazlah/features/product/domain/product.dart';
import 'package:jazlah/features/search/data/mock_search_repository.dart';
import 'package:jazlah/features/search/domain/search.dart';

// Contract §3.1, literally.
const _season = '''
{
  "hijriYear": 1448,
  "phase": "early",
  "bookingOpensAt": "2027-04-25T21:00:00.000Z",
  "earlyBookingEndsAt": "2027-05-05T20:59:59.000Z",
  "lastBookingDate": "2027-05-15",
  "eidDate": "2027-05-16",
  "cancelUntilHoursBefore": 48,
  "days": [
    {
      "date": "2027-05-16",
      "label": { "ar": "يوم العيد", "en": "Eid day" },
      "hijriDay": 10,
      "methods": "both",
      "cookingAllowed": false,
      "slots": [{ "start": "07:00", "end": "11:00" }, { "start": "13:00", "end": "17:00" }]
    }
  ]
}
''';

// Contract §3.2, literally.
const _days = '''
{
  "vendorId": "7e1f…",
  "phase": "direct",
  "days": [
    {
      "date": "2027-05-16",
      "label": { "ar": "يوم العيد", "en": "Eid day" },
      "hijriDay": 10,
      "methods": "both",
      "cookingAllowed": false,
      "capacity": 50,
      "remaining": 12,
      "isAvailable": true,
      "slots": [
        { "id": "a1b2c3d4-0000-4000-8000-000000000001", "start": "07:00", "end": "11:00", "capacity": 30, "remaining": 0, "isAvailable": false },
        { "id": "a1b2c3d4-0000-4000-8000-000000000002", "start": "13:00", "end": "17:00", "capacity": 20, "remaining": 12, "isAvailable": true }
      ],
      "cuts": [
        { "cutId": "0b8e1d52-7c41-4a3e-9f10-2a6b5c4d3e21", "name": { "ar": "أرباع", "en": "Quarters" }, "available": true, "unavailableReason": null },
        { "cutId": "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d", "name": { "ar": "مفروم", "en": "Minced" }, "available": false,
          "unavailableReason": { "ar": "هذا التقطيع غير متاح في هذا اليوم", "en": "This cut is not available on this day" } }
      ]
    }
  ]
}
''';

const ProductQuery _all = (categoryId: null, vendorId: null, sort: ProductSort.popular, orderType: null, dishId: null);

void main() {
  group('contract JSON', () {
    test('§3.1 season', () {
      final s = AdhaSeason.fromJson(jsonDecode(_season) as Map<String, dynamic>);
      expect(
        (s.hijriYear, s.phase, s.lastBookingDate, s.eidDate, s.cancelUntilHoursBefore),
        (
          1448,
          AdhaPhase.early,
          '2027-05-15',
          '2027-05-16',
          48,
        ),
      );
      expect(s.bookingOpensAt, DateTime.utc(2027, 4, 25, 21));
      expect(s.earlyBookingEndsAt, DateTime.utc(2027, 5, 5, 20, 59, 59));
      final d = s.days.single;
      expect(
        (d.date, d.label.ar, d.label.en, d.hijriDay, d.methods, d.cookingAllowed),
        (
          '2027-05-16',
          'يوم العيد',
          'Eid day',
          10,
          Fulfilment.both,
          false,
        ),
      );
      expect([for (final w in d.slots) '${w.start}-${w.end}'], ['07:00-11:00', '13:00-17:00']);
    });

    test('§3.2 vendor days', () {
      final v = AdhaVendorDays.fromJson(jsonDecode(_days) as Map<String, dynamic>);
      expect((v.vendorId, v.phase), ('7e1f…', AdhaPhase.direct));
      final d = v.days.single;
      expect((d.capacity, d.remaining, d.isAvailable), (50, 12, true));
      expect(
        [for (final s in d.slots) (s.id.substring(24), s.start, s.end, s.capacity, s.remaining, s.isAvailable)],
        [
          ('000000000001', '07:00', '11:00', 30, 0, false),
          ('000000000002', '13:00', '17:00', 20, 12, true),
        ],
      );
      expect(
        [for (final c in d.cuts) (c.name.ar, c.available, c.unavailableReason?.ar)],
        [
          ('أرباع', true, null),
          ('مفروم', false, 'هذا التقطيع غير متاح في هذا اليوم'),
        ],
      );
    });

    test('order adha field, and unknown phases sell nothing', () {
      final o = AdhaOrderInfo.fromJson(const {
        'slotId': 'a1b2c3d4-0000-4000-8000-000000000002',
        'slotStart': '13:00',
        'slotEnd': '17:00',
        'cancelUntil': '2027-05-14T10:00:00.000Z',
      });
      expect((o.slotStart, o.slotEnd, o.cancelUntil), ('13:00', '17:00', DateTime.utc(2027, 5, 14, 10)));
      expect(adhaPhaseFrom('later'), AdhaPhase.closed);
    });
  });

  group('phase (§2.3)', () {
    AdhaPhase at(DateTime now, {bool active = true}) => adhaPhaseAt(
      now: now,
      bookingOpensAt: DateTime.utc(2027, 4, 25, 21),
      earlyBookingEndsAt: DateTime.utc(2027, 5, 5, 20, 59, 59),
      lastBookingDate: '2027-05-15',
      active: active,
    );

    test('at each boundary', () {
      expect(at(DateTime.utc(2027, 4, 25, 20, 59)), AdhaPhase.closed);
      expect(at(DateTime.utc(2027, 4, 25, 21)), AdhaPhase.early);
      expect(at(DateTime.utc(2027, 5, 5, 20, 59, 58)), AdhaPhase.early);
      expect(at(DateTime.utc(2027, 5, 5, 21)), AdhaPhase.direct);
      // The end of 15 May in Riyadh is 20:59:59 UTC.
      expect(at(DateTime.utc(2027, 5, 15, 20, 59)), AdhaPhase.direct);
      expect(at(DateTime.utc(2027, 5, 15, 21)), AdhaPhase.closed);
      expect(at(DateTime.utc(2027, 5), active: false), AdhaPhase.closed);
      expect(
        adhaPhaseAt(
          now: DateTime.utc(2027, 4, 26),
          bookingOpensAt: DateTime.utc(2027, 4, 25, 21),
          earlyBookingEndsAt: null,
          lastBookingDate: '2027-05-15',
        ),
        AdhaPhase.direct,
      );
    });

    test('the mock computes it, and the text to show', () async {
      Future<AdhaSeason> s(DateTime now) async =>
          (await MockAdhaRepository(now: () => now, delay: Duration.zero).season())!;
      final before = DateTime.utc(2027, 4, 20);
      final early = DateTime.utc(2027, 5);
      final direct = DateTime.utc(2027, 5, 10);
      final after = DateTime.utc(2027, 5, 16);
      expect(
        [
          for (final n in [before, early, direct, after]) (await s(n)).phase,
        ],
        [
          AdhaPhase.closed,
          AdhaPhase.early,
          AdhaPhase.direct,
          AdhaPhase.closed,
        ],
      );
      expect(
        [
          for (final n in [before, early, direct, after]) (await s(n)).phaseText(n),
        ],
        [
          AdhaPhaseText.opensAt,
          AdhaPhaseText.openEarly,
          AdhaPhaseText.openDirect,
          AdhaPhaseText.ended,
        ],
      );
      final season = await s(early);
      expect(season.days.map((d) => d.label.ar), [
        'يوم العيد',
        'أول أيام التشريق',
        'ثاني أيام التشريق',
        'ثالث أيام التشريق',
      ]);
      expect(season.days.map((d) => d.hijriDay), [10, 11, 12, 13]);
      expect(await MockAdhaRepository(active: false, delay: Duration.zero).season(), isNull);
    });
  });

  group('mock days', () {
    final repo = MockAdhaRepository(delay: Duration.zero);

    test('the counts (Eid morning full, as §3.2), and Eid day refuses the mince', () async {
      final v = await repo.days(vendorId: MockAdhaRepository.vendorId);
      expect(v.phase, AdhaPhase.early);
      expect(v.days.map((d) => d.remaining), [40, 12, 0, 40]);
      expect(v.days.map((d) => d.isAvailable), [true, true, false, true]);
      expect(v.days.first.slots.map((s) => s.id.substring(24)), ['000000000001', '000000000002']);
      final eid = {for (final c in v.days.first.cuts) c.name.ar: c};
      expect(eid.keys, ['كاملة بدون تقطيع', 'أرباع', 'قطع للطبخ', 'مفروم ومقطّع صغير']);
      expect(eid['مفروم ومقطّع صغير']!.available, isFalse);
      expect(eid['مفروم ومقطّع صغير']!.unavailableReason!.en, 'This cut is not available on this day');
      expect(eid['أرباع']!.unavailableReason, isNull);
      expect(v.days[1].cuts.every((c) => c.available), isTrue);
    });

    test('a product narrows the cuts; closed and unknown answers', () async {
      final hashi = await repo.days(vendorId: MockAdhaRepository.vendorId, productId: 'p-falah-adha-hashi');
      expect(hashi.days.first.cuts.map((c) => c.name.ar), ['أرباع']);
      final closed = await MockAdhaRepository(now: () => DateTime.utc(2027, 4), delay: Duration.zero).days(
        vendorId: MockAdhaRepository.vendorId,
      );
      expect(closed.days.every((d) => !d.isAvailable && d.slots.every((s) => !s.isAvailable)), isTrue);
      await expectLater(
        repo.days(vendorId: 'v-waha'),
        throwsA(isA<ApiError>().having((e) => e.code, 'code', 'NOT_FOUND')),
      );
      await expectLater(
        MockAdhaRepository(active: false, delay: Duration.zero).days(vendorId: MockAdhaRepository.vendorId),
        throwsA(isA<ApiError>()),
      );
    });
  });

  group('catalog mock', () {
    final catalog = MockCatalogRepository(delay: Duration.zero);

    test('Adha offers only in an Adha list', () async {
      final normal = (await catalog.products(_all, limit: 200)).items;
      expect(normal.where((p) => MockCatalogRepository.isAdha(p.id)), isEmpty);
      final adha = (await catalog.products(adhaProductsQuery)).items;
      expect(
        [for (final p in adha) (p.name.ar, p.minPriceHalalas, p.subtitle!.ar, p.vendorId)],
        [
          ('خروف نعيمي', 125000, '45 إلى 55 كجم', 'v-falah'),
          ('ماعز بلدي', 110000, '30 إلى 40 كجم', 'v-falah'),
          ('حاشي (ناقة صغيرة)', 950000, 'سبع حصص', 'v-falah'),
        ],
      );
      for (final p in adha) {
        expect(MockProductRepository.detail(p).cuts, isNotEmpty, reason: p.id);
      }
    });

    test('never in search', () async {
      final r = await MockSearchRepository(delay: Duration.zero).search(
        const SearchQuery(text: 'خروف نعيمي'),
        limit: 200,
      );
      expect(r.items.where((p) => MockCatalogRepository.isAdha(p.id)), isEmpty);
      final all = await MockSearchRepository(delay: Duration.zero).search(const SearchQuery(), limit: 200);
      expect(all.items.where((p) => MockCatalogRepository.isAdha(p.id)), isEmpty);
    });
  });

  group('providers', () {
    ProviderContainer container({required bool on}) {
      final c = ProviderContainer(
        overrides: [
          featureOnProvider(Feature.adha).overrideWithValue(on),
          adhaRepositoryProvider.overrideWithValue(MockAdhaRepository(delay: Duration.zero)),
          catalogRepositoryProvider.overrideWithValue(MockCatalogRepository(delay: Duration.zero)),
        ],
      );
      addTearDown(c.dispose);
      return c;
    }

    test('flag off: no season, no offers, hidden', () async {
      final c = container(on: false)..listen(adhaVisibleProvider, (_, _) {});
      expect(await c.read(adhaSeasonProvider.future), isNull);
      expect(await c.read(adhaProductsProvider.future), isEmpty);
      expect(c.read(adhaVisibleProvider), isFalse);
    });

    test('flag on: visible once the season loads', () async {
      final c = container(on: true)..listen(adhaVisibleProvider, (_, _) {});
      expect(c.read(adhaVisibleProvider), isFalse, reason: 'false while loading');
      expect((await c.read(adhaSeasonProvider.future))!.hijriYear, 1448);
      expect(c.read(adhaVisibleProvider), isTrue);
      expect(await c.read(adhaProductsProvider.future), hasLength(3));
      final days = await c.read(adhaDaysProvider((vendorId: 'v-falah', productId: null)).future);
      expect(days.days, hasLength(4));
    });
  });
}
