import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/animals/domain/animal.dart' show Json;
import 'package:jazlah/features/animals/presentation/animal_detail_screen.dart';
import 'package:jazlah/features/animals/presentation/animal_schedule_screen.dart';
import 'package:jazlah/features/animals/presentation/animals_list_screen.dart';

import '../../helpers/golden_fonts.dart';
import 'animals_test.dart' show FakeAnimals, pumpAnimals, tapText, waitingOccasion;

/// The seeded animal [id] with [change] laid over it.
FakeAnimals _with(String id, Json change) {
  final repo = FakeAnimals();
  repo.of(id).addAll(change);
  return repo;
}

FakeAnimals _failing() => FakeAnimals()..failWith = const ApiError(code: 'INTERNAL');

void main() {
  setUpAll(loadGoldenFonts);

  const list = AnimalsListScreen();
  const due = AnimalDetailScreen(id: 'a2');
  const paid = AnimalDetailScreen(id: 'a1');
  const booked = AnimalDetailScreen(id: 'a3');
  const schedule = AnimalScheduleScreen(id: 'a1');

  // (name, screen, repository, height). Figma: list 131-73517, 73643, 73698; detail 131-73744, 73817, 73884, 73990.
  // The rest have no frame (not-built-yet.md).
  final cases = <(String, Widget, FakeAnimals Function(), double)>[
    ('list', list, FakeAnimals.new, 844),
    ('list_empty', list, () => FakeAnimals()..animals.clear(), 844),
    ('list_error', list, _failing, 844),
    ('detail_due', due, FakeAnimals.new, 844),
    ('detail_pending', due, () => _with('a2', {'paymentPending': true}), 844),
    ('detail_paid', paid, FakeAnimals.new, 844),
    ('detail_scheduled', booked, FakeAnimals.new, 844),
    (
      'detail_unpaid',
      booked,
      () => _with('a3', {
        'order': {
          'id': 'o1',
          'number': 'JZ-261117-0088',
          'status': 'pending_payment',
          'fulfilmentDate': '2026-11-20',
          'expiresAt': '2026-11-17T09:15:00.000Z',
        },
      }),
      844,
    ),
    ('detail_linked', paid, () => _with('a1', {'status': 'linked_occasion', 'occasionRequestId': 'oc1'}), 844),
    ('detail_slaughtered', booked, () => _with('a3', {'status': 'slaughtered'}), 844),
    (
      'detail_cancelled',
      paid,
      () => _with('a1', {
        'status': 'cancelled',
        'cancelReason': 'vendor_cancelled',
        'cancelNote': 'مرض الحيوان قبل الذبح.',
        'refundStatus': 'refunded',
      }),
      844,
    ),
    ('detail_error', paid, _failing, 844),
    ('schedule', schedule, FakeAnimals.new, 2000),
  ];

  for (final lang in ['ar', 'en']) {
    for (final (name, screen, repo, height) in cases) {
      testWidgets(
        '$name ($lang)',
        // Text rasterises differently per OS: the goldens are made and checked on Linux (CI).
        skip: !Platform.isLinux,
        (t) async {
          await pumpAnimals(t, screen, repo(), locale: lang, height: height);
          await expectLater(find.byWidget(screen), matchesGoldenFile('goldens/animals_${name}_$lang.png'));
        },
      );
    }

    testWidgets('detail_loading ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpAnimals(t, due, FakeAnimals(hangs: true), locale: lang, height: 844, settle: false);
      await expectLater(find.byWidget(due), matchesGoldenFile('goldens/animals_detail_loading_$lang.png'));
    });

    testWidgets('list_loading ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpAnimals(t, list, FakeAnimals(hangs: true), locale: lang, height: 844, settle: false);
      await expectLater(find.byWidget(list), matchesGoldenFile('goldens/animals_list_loading_$lang.png'));
    });

    testWidgets('schedule_pickup ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpAnimals(t, schedule, FakeAnimals(), locale: lang, height: 2000);
      await tapText(t, lang == 'ar' ? 'استلام من المتجر' : 'Pick up from store');
      await tapText(t, '19'); // full: why, and no totals
      await expectLater(find.byWidget(schedule), matchesGoldenFile('goldens/animals_schedule_pickup_$lang.png'));
    });

    // The sheets alone: a scrim over the page rasterises differently per CPU.
    testWidgets('deposit_sheet ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpAnimals(t, due, FakeAnimals(), locale: lang, height: 844);
      await tapText(t, lang == 'ar' ? 'ادفع العربون 1,900.00 ر.س' : 'Pay the deposit 1,900.00 SAR');
      await tapText(t, lang == 'ar' ? 'بطاقة مدى' : 'mada card');
      await expectLater(
        find.byType(JBottomSheet),
        matchesGoldenFile('goldens/animals_deposit_sheet_$lang.png'),
      );
    });

    testWidgets('link_sheet ($lang)', skip: !Platform.isLinux, (t) async {
      await pumpAnimals(t, paid, FakeAnimals(), locale: lang, height: 1200, occasions: await waitingOccasion());
      await tapText(t, lang == 'ar' ? 'اربطه بطلب مناسبة' : 'Link to an occasion request');
      await expectLater(find.byType(JBottomSheet), matchesGoldenFile('goldens/animals_link_sheet_$lang.png'));
    });
  }
}
