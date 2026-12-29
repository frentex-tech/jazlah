import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/visits/data/visits_repository.dart';
import 'package:jazlah/features/visits/presentation/my_visits_screen.dart';
import 'package:jazlah/features/visits/presentation/visit_booking_screen.dart';
import 'package:jazlah/features/visits/presentation/visit_detail_screen.dart';
import 'package:jazlah/features/visits/presentation/visit_vendors_screen.dart';

import '../../helpers/golden_fonts.dart';
import '../../helpers/pump_screen.dart';
import 'visit_screens_test.dart' show EmptyVisitsRepo, seedBooking, visitsOverrides, visitsRepo;

/// The mock map's photo decodes differently on arm64 and amd64: goldens draw no photo (as home's).
class _NoPhotos extends CachingAssetBundle {
  @override
  Future<ByteData> load(String key) =>
      key.endsWith('.jpg') ? Future.error(FlutterError('no photos in goldens')) : rootBundle.load(key);
}

/// Figma 131-72999 (booking) and 131-73341 (detail) with their states, in AR and EN; the clock is fixed at
/// 2027-01-03 10:00 Riyadh. Made on Linux (CI).
void main() {
  setUpAll(loadGoldenFonts);

  for (final lang in ['ar', 'en']) {
    Future<void> golden(WidgetTester t, String name) =>
        expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/visits_${name}_$lang.png'));

    Future<void> pump(WidgetTester t, Widget screen, MockVisitsRepository repo, {bool settle = true}) async {
      await t.pumpScreen(
        DefaultAssetBundle(bundle: _NoPhotos(), child: screen),
        overrides: visitsOverrides(repo),
        prefs: {'locale': lang, 'onboardingSeen': true},
      );
      if (settle) await t.pumpAndSettle();
    }

    const booking = VisitBookingScreen(vendorId: MockVisitsRepository.platformId);

    testWidgets('booking default ($lang)', skip: !Platform.isLinux, (t) async {
      await pump(t, booking, visitsRepo());
      await golden(t, 'booking_default');
    });

    testWidgets('booking filled ($lang)', skip: !Platform.isLinux, (t) async {
      await pump(t, booking, visitsRepo());
      await t.tap(find.text('4'));
      await t.pumpAndSettle();
      await t.tap(find.text(lang == 'ar' ? '8:00 ص' : '8:00 AM'));
      await t.pumpAndSettle();
      final more = find.bySemanticsLabel(lang == 'ar' ? 'زائر إضافي' : 'One more visitor');
      await t.tap(more);
      await t.pump();
      await t.tap(more);
      await t.pumpAndSettle();
      await golden(t, 'booking_filled');
    });

    testWidgets('booking day full ($lang)', skip: !Platform.isLinux, (t) async {
      await pump(t, booking, visitsRepo());
      await t.tap(find.text('5'));
      await t.pumpAndSettle();
      await golden(t, 'booking_day_full');
    });

    testWidgets('booking loading ($lang)', skip: !Platform.isLinux, (t) async {
      await pump(t, booking, visitsRepo(delay: const Duration(seconds: 1)), settle: false);
      await golden(t, 'booking_loading');
      await t.pumpAndSettle(const Duration(seconds: 1));
    });

    testWidgets('booking empty ($lang)', skip: !Platform.isLinux, (t) async {
      await pump(t, booking, EmptyVisitsRepo());
      await golden(t, 'booking_empty');
    });

    testWidgets('booking error ($lang)', skip: !Platform.isLinux, (t) async {
      await pump(t, booking, visitsRepo()..fail = const ApiError(code: 'INTERNAL'));
      await golden(t, 'booking_error');
    });

    testWidgets('detail booked ($lang)', skip: !Platform.isLinux, (t) async {
      final repo = visitsRepo();
      final b = await seedBooking(repo);
      await pump(t, VisitDetailScreen(id: b.id), repo);
      await golden(t, 'detail_booked');
    });

    // P5M-1: the English labels stack instead of being cut.
    testWidgets('detail cancel dialog ($lang)', skip: !Platform.isLinux, (t) async {
      final repo = visitsRepo();
      final b = await seedBooking(repo);
      await pump(t, VisitDetailScreen(id: b.id), repo);
      final cancel = find.text(lang == 'ar' ? 'إلغاء الحجز' : 'Cancel booking');
      await t.ensureVisible(cancel);
      await t.pumpAndSettle();
      await t.tap(cancel);
      await t.pumpAndSettle();
      await golden(t, 'detail_cancel_dialog');
    });

    testWidgets('detail cancelled ($lang)', skip: !Platform.isLinux, (t) async {
      final repo = visitsRepo();
      final b = await seedBooking(repo);
      await repo.cancel(b.id);
      await pump(t, VisitDetailScreen(id: b.id), repo);
      await golden(t, 'detail_cancelled');
    });

    testWidgets('detail loading ($lang)', skip: !Platform.isLinux, (t) async {
      await pump(
        t,
        const VisitDetailScreen(id: 'vb-4821'),
        visitsRepo(delay: const Duration(seconds: 1)),
        settle: false,
      );
      await golden(t, 'detail_loading');
      await t.pumpAndSettle(const Duration(seconds: 1));
    });

    testWidgets('detail error ($lang)', skip: !Platform.isLinux, (t) async {
      await pump(t, const VisitDetailScreen(id: 'vb-4821'), visitsRepo()..fail = const ApiError(code: 'INTERNAL'));
      await golden(t, 'detail_error');
    });

    testWidgets('vendors list ($lang)', skip: !Platform.isLinux, (t) async {
      await pump(t, const VisitVendorsScreen(), visitsRepo());
      await golden(t, 'vendors');
    });

    testWidgets('my visits upcoming ($lang)', skip: !Platform.isLinux, (t) async {
      final repo = visitsRepo();
      await seedBooking(
        repo,
        vendorId: MockVisitsRepository.partnerId,
        date: '2027-01-04',
        start: '08:00',
        visitors: 3,
      );
      await seedBooking(repo);
      await pump(t, const MyVisitsScreen(), repo);
      await golden(t, 'my_visits_upcoming');
    });
  }
}
