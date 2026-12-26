import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/geo/geo_point.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/addresses/domain/address.dart';
import 'package:jazlah/features/addresses/presentation/address_providers.dart';
import 'package:jazlah/features/occasions/data/occasions_repository.dart';
import 'package:jazlah/features/occasions/domain/occasion.dart';
import 'package:jazlah/features/occasions/presentation/occasion_wizard_screen.dart';
import 'package:jazlah/features/occasions/presentation/occasion_wizard_widgets.dart';
import 'package:jazlah/features/occasions/presentation/occasions_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';

import '../../helpers/pump_screen.dart';

final AppLocalizations _ar = lookupAppLocalizations(const Locale('ar'));

const _addresses = [
  Address(id: 'a1', label: 'المنزل', point: GeoPoint(24.81, 46.61), isDefault: true, city: 'الرياض'),
  Address(id: 'a4', label: 'المزرعة', point: GeoPoint(26.33, 43.97), isDefault: false, city: 'بريدة'),
];

/// The mock on a fixed day (days from 2027-01-11: the 12th full, the 15th closed), counting the calls.
class _Repo extends MockOccasionsRepository {
  _Repo({this.submitError, this.earlyDay = false})
    : super(now: () => DateTime.utc(2027, 1, 4, 9), delay: Duration.zero, seed: false);

  final ApiError? submitError;

  /// Answer a day before `earliestDate` too (the server never does; the screen must hide it).
  final bool earlyDay;
  int submits = 0;
  final keys = <String?>[];
  final estimates = <OccasionEstimateInput>[];

  /// Pickup estimates answer this late, so a stale answer could land after a newer one.
  Duration pickupDelay = Duration.zero;

  @override
  Future<OccasionEstimate> estimate(OccasionEstimateInput input) async {
    estimates.add(input);
    if (input.fulfilment == OccasionFulfilment.pickup) await Future<void>.delayed(pickupDelay);
    return super.estimate(input);
  }

  @override
  Future<Availability> availability({required OccasionFulfilment fulfilment, String? addressId}) async {
    final a = await super.availability(fulfilment: fulfilment, addressId: addressId);
    if (!earlyDay || !a.covered) return a;
    return Availability(
      covered: true,
      earliestDate: a.earliestDate,
      days: [
        const AvailabilityDay(date: '2027-01-10', status: OccasionDayStatus.available, remaining: 9),
        ...a.days,
      ],
      arrivalWindows: a.arrivalWindows,
    );
  }

  @override
  Future<OccasionDetail> submit(OccasionRequestInput input, {String? idempotencyKey}) async {
    submits++;
    keys.add(idempotencyKey);
    await Future<void>.delayed(const Duration(milliseconds: 100));
    if (submitError != null) throw submitError!;
    return super.submit(input, idempotencyKey: idempotencyKey);
  }
}

Future<void> _pump(WidgetTester tester, _Repo repo) => tester.pumpPushed(
  const OccasionWizardScreen(),
  overrides: [
    occasionsRepositoryProvider.overrideWithValue(repo),
    addressesProvider.overrideWith((_) async => _addresses),
  ],
);

Finder _button(String label) => find.widgetWithText(JButton, label);
bool _enabled(WidgetTester tester, String label) => tester.widget<JButton>(_button(label)).onPressed != null;

Future<void> _scrollTo(WidgetTester tester, Finder f) =>
    tester.scrollUntilVisible(f, 200, scrollable: find.byType(Scrollable).first);

/// Scrolls up to [f]: the host name sits above the lines since #959.
Future<void> _scrollUpTo(WidgetTester tester, Finder f) async {
  await tester.scrollUntilVisible(f, -200, scrollable: find.byType(Scrollable).first);
  await tester.pumpAndSettle();
}

/// Scrolls up to [f] and taps it whole (not on the viewport's edge).
Future<void> _tapAbove(WidgetTester tester, Finder f) async {
  await tester.scrollUntilVisible(f, -200, scrollable: find.byType(Scrollable).first);
  await tester.ensureVisible(f);
  await tester.pump();
  await tester.tap(f);
}

/// Type, then the animal and quantity [qty] on step 2, with the debounced estimate answered.
Future<void> _toLines(WidgetTester tester, {String animal = 'خروف نعيمي', int qty = 1}) async {
  await tester.tap(find.text('عقيقة'));
  await tester.pump();
  await tester.tap(_button(_ar.occNext));
  await tester.pumpAndSettle();
  // Below the host name since #959: on a small screen it may start out of view.
  await tester.ensureVisible(find.text(animal));
  await tester.pumpAndSettle();
  await tester.tap(find.text(animal));
  await tester.pump();
  for (var i = 1; i < qty; i++) {
    await tester.tap(find.byIcon(JIcons.plus).at(1));
    await tester.pump();
  }
  await tester.pump(const Duration(milliseconds: 350));
  await tester.pumpAndSettle();
}

/// Type, then the details (quantity [qty]); ends on step 3.
Future<void> _toDate(WidgetTester tester, {String animal = 'خروف نعيمي', int qty = 1}) async {
  await _toLines(tester, animal: animal, qty: qty);
  await _toDateFromLines(tester);
}

/// The host name, then Next to step 3.
Future<void> _toDateFromLines(WidgetTester tester) async {
  await _scrollUpTo(tester, find.widgetWithText(JTextField, _ar.occHostName));
  await tester.enterText(find.widgetWithText(JTextField, _ar.occHostName), 'أبو خالد');
  await tester.pump();
  await tester.tap(_button(_ar.occNext));
  await tester.pumpAndSettle();
}

/// Taps an available day and lets the debounced estimate answer.
Future<void> _pickDay(WidgetTester tester, String day) async {
  await _scrollTo(tester, find.text(day));
  await tester.tap(find.text(day));
  await tester.pump(const Duration(milliseconds: 350));
  await tester.pumpAndSettle();
}

void main() {
  // QA N-6: at 320×568 with the keyboard up, step 2 overflowed (151px on the simulator, whose keyboard is taller: 400
  // here) and step 3 opened at step 2's scroll offset, so it looked as if Next did nothing.
  for (final keyboard in [260.0, 336.0, 400.0]) {
    testWidgets('details at 320×568, keyboard $keyboard: no overflow, and Next reaches step 3', (tester) async {
      await _pump(tester, _Repo());
      tester.view.physicalSize = const Size(320, 568);
      await tester.pumpAndSettle();
      await _toLines(tester);
      await _scrollUpTo(tester, find.widgetWithText(JTextField, _ar.occHostName));
      await tester.enterText(find.widgetWithText(JTextField, _ar.occHostName), 'أبو خالد');
      tester.view
        ..viewInsets = FakeViewPadding(bottom: keyboard)
        ..padding = const FakeViewPadding(top: 47, bottom: 34); // a notched phone's safe area
      addTearDown(tester.view.resetViewInsets);
      addTearDown(tester.view.resetPadding);
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);

      await _scrollTo(tester, _button(_ar.occNext));
      await tester.ensureVisible(_button(_ar.occNext)); // whole, not on the viewport's edge
      await tester.pumpAndSettle();
      await tester.tap(_button(_ar.occNext));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
      expect(find.text(_ar.occStep(3, 3, _ar.occStepDate)), findsOneWidget);
    });
  }

  testWidgets('type step: Next is disabled until a type is chosen', (tester) async {
    await _pump(tester, _Repo());
    await tester.pumpAndSettle();
    expect(find.text(_ar.occStep(1, 3, _ar.occStepType)), findsOneWidget);
    expect(_enabled(tester, _ar.occNext), isFalse);
    await _scrollTo(tester, find.text(_ar.occQuoteNote));
    expect(find.text(_ar.occQuoteNote), findsOneWidget);
    await tester.tap(find.text('عقيقة'));
    await tester.pump();
    expect(_enabled(tester, _ar.occNext), isTrue);
  });

  testWidgets('details: an empty host name shows the error and blocks Next; back returns to step 1', (tester) async {
    await _pump(tester, _Repo());
    await tester.pumpAndSettle();
    await tester.tap(find.text('عقيقة'));
    await tester.pump();
    await tester.tap(_button(_ar.occNext));
    await tester.pumpAndSettle();
    expect(find.text(_ar.occStep(2, 3, _ar.occStepDetails)), findsOneWidget);
    expect(_enabled(tester, _ar.occNext), isFalse); // no animal yet
    await tester.tap(find.text('خروف حري'));
    await tester.pump();
    await tester.tap(_button(_ar.occNext));
    await tester.pump();
    expect(find.text(_ar.occHostNameRequired), findsOneWidget);
    expect(_enabled(tester, _ar.occNext), isFalse);
    await tester.enterText(find.widgetWithText(JTextField, _ar.occHostName), 'فهد');
    await tester.pump();
    expect(find.text(_ar.occHostNameRequired), findsNothing);
    expect(_enabled(tester, _ar.occNext), isTrue);

    await tester.binding.handlePopRoute(); // the system back
    await tester.pumpAndSettle();
    expect(find.text(_ar.occStep(1, 3, _ar.occStepType)), findsOneWidget);
  });

  testWidgets('details: the host name comes first; guests start at 30 and move by 30 (#959)', (tester) async {
    await _pump(tester, _Repo());
    await tester.pumpAndSettle();
    await tester.tap(find.text('عقيقة'));
    await tester.pump();
    await tester.tap(_button(_ar.occNext));
    await tester.pumpAndSettle();
    final host = tester.getTopLeft(find.widgetWithText(JTextField, _ar.occHostName)).dy;
    expect(host, lessThan(tester.getTopLeft(find.text(_ar.occGuests)).dy));

    final guests = find.descendant(of: find.widgetWithText(Row, _ar.occGuests), matching: find.byType(JStepper));
    int value() => tester.widget<JStepper>(guests).value;
    expect((value(), tester.widget<JStepper>(guests).min), (30, 30));
    await tester.tap(find.descendant(of: guests, matching: find.bySemanticsLabel(_ar.productIncrease)));
    await tester.pump();
    expect(value(), 60);
    await tester.tap(find.descendant(of: guests, matching: find.bySemanticsLabel(_ar.productIncrease)));
    await tester.pump();
    await tester.tap(find.descendant(of: guests, matching: find.bySemanticsLabel(_ar.productDecrease)));
    await tester.pump();
    expect(value(), 60);
  });

  testWidgets('the cook switch shows only with cook options; a dish disables pickup', (tester) async {
    await _pump(tester, _Repo());
    await tester.pumpAndSettle();
    await tester.tap(find.text('عقيقة'));
    await tester.pump();
    await tester.tap(_button(_ar.occNext));
    await tester.pumpAndSettle();
    await tester.tap(find.text('خروف حري'));
    await tester.pump();
    expect(find.byType(JSwitch), findsNothing);
    await tester.tap(find.text('خروف نعيمي'));
    await tester.pump();
    expect(find.byType(JSwitch), findsOneWidget);
    await tester.tap(find.byType(JSwitch));
    await tester.pump();
    expect(find.widgetWithText(JChip, 'مندي'), findsOneWidget);
    await tester.enterText(find.widgetWithText(JTextField, _ar.occHostName), 'أبو خالد');
    await tester.pump();
    await tester.tap(_button(_ar.occNext));
    await tester.pumpAndSettle();
    expect(tester.widget<JChip>(find.widgetWithText(JChip, _ar.occPickup)).onTap, isNull);
    expect(find.text(_ar.occPickupCookDisabled), findsOneWidget);
  });

  testWidgets('days before earliestDate are absent; full and closed days cannot be chosen', (tester) async {
    await _pump(tester, _Repo(earlyDay: true));
    await tester.pumpAndSettle();
    await _toDate(tester);
    expect(find.text('10'), findsNothing);
    expect(find.text('11'), findsOneWidget);
    for (final d in ['12', '15']) {
      await _pickDay(tester, d);
      expect(find.text(_ar.occChooseDayFirst), findsOneWidget);
      expect(_enabled(tester, _ar.occSubmit), isFalse);
    }
    await _pickDay(tester, '13');
    expect(find.text(_ar.occChooseDayFirst), findsNothing);
    // Never ISO: the day as words, in Riyadh time.
    expect(find.textContaining('2027-01-13'), findsNothing);
    expect(find.textContaining(_ar.occRiyadhTime('').trim()), findsOneWidget);
    expect(_enabled(tester, _ar.occSubmit), isTrue);
  });

  testWidgets('an uncovered address shows the banner and blocks submit', (tester) async {
    await _pump(tester, _Repo());
    await tester.pumpAndSettle();
    await _toDate(tester);
    await tester.tap(find.text('المزرعة'));
    await tester.pumpAndSettle();
    expect(find.text(_ar.occOutOfCoverageTitle), findsOneWidget);
    expect(find.text(_ar.occEventDay), findsNothing);
    expect(_enabled(tester, _ar.occSubmit), isFalse);
  });

  testWidgets('step 2 prices the lines before the day and place: Ex A as the API sends it; VAT is not added', (
    tester,
  ) async {
    await _pump(tester, _Repo());
    await tester.pumpAndSettle();
    await _toLines(tester, qty: 2);
    final card = find.byType(OccasionEstimateCard);
    await _scrollTo(tester, find.text(_ar.occEstimate));
    expect(find.descendant(of: card, matching: find.text('2 × خروف نعيمي')), findsOneWidget);
    final vat = find.descendant(of: card, matching: find.text('شامل ضريبة القيمة المضافة 15%'));
    expect(vat, findsOneWidget);
    // The vat row is the caption under the total, as on the quote card: not a summed row with an amount.
    expect(find.descendant(of: card, matching: find.text('394.57 ${_ar.currency}')), findsNothing);
    final total = find.descendant(of: card, matching: find.text(_ar.occTotal));
    expect(tester.getTopLeft(vat).dy, greaterThan(tester.getTopLeft(total).dy));
    expect(
      tester.getTopLeft(vat).dy,
      greaterThan(tester.getTopLeft(find.descendant(of: card, matching: find.text('2 × خروف نعيمي'))).dy),
    );
    expect(find.descendant(of: card, matching: find.text('3,025.00 ${_ar.currency}')), findsOneWidget);
    expect(find.text('3,419.57 ${_ar.currency}'), findsNothing); // total + VAT
    expect(find.descendant(of: card, matching: find.text('907.50 ${_ar.currency}')), findsOneWidget);
    expect(find.descendant(of: card, matching: find.text('2,117.50 ${_ar.currency}')), findsOneWidget);
    // The card sits right after the lines; the host name is at the top of the step (#959).
    expect(
      tester.getTopLeft(card).dy,
      greaterThan(tester.getTopLeft(find.widgetWithText(JTextField, _ar.occHostName)).dy),
    );
  });

  Finder total(String amount) =>
      find.descendant(of: find.byType(OccasionEstimateCard), matching: find.text('$amount ${_ar.currency}'));

  Future<void> settle(WidgetTester tester) async {
    await tester.pump(const Duration(milliseconds: 350));
    await tester.pumpAndSettle();
  }

  testWidgets('step 3 prices the address, day and window; pickup drops the delivery fee', (tester) async {
    final repo = _Repo();
    await _pump(tester, repo);
    await tester.pumpAndSettle();
    await _toDate(tester, qty: 2);
    await settle(tester);
    expect((repo.estimates.last.fulfilment, repo.estimates.last.addressId), (OccasionFulfilment.delivery, 'a1'));
    await _pickDay(tester, '13');
    final sent = repo.estimates.last;
    expect((sent.eventDate, sent.window), ('2027-01-13', (start: '08:00', end: '10:00')));
    await _scrollTo(tester, find.byType(OccasionEstimateCard));
    expect(total('3,025.00'), findsOneWidget); // 2 × 1,500 + delivery 25
    await _tapAbove(tester, find.text(_ar.occPickup));
    await settle(tester);
    final pickup = repo.estimates.last;
    expect((pickup.fulfilment, pickup.addressId, pickup.eventDate), (OccasionFulfilment.pickup, null, null));
    await _scrollTo(tester, find.byType(OccasionEstimateCard));
    expect(total('3,000.00'), findsNWidgets(2)); // the line and the total: no delivery line for pickup
    expect(total('3,025.00'), findsNothing);
  });

  testWidgets('a changed address re-estimates with it; an uncovered one shows no card', (tester) async {
    final repo = _Repo();
    await _pump(tester, repo);
    await tester.pumpAndSettle();
    await _toDate(tester, qty: 2);
    await settle(tester);
    await _tapAbove(tester, find.text('المزرعة'));
    await settle(tester);
    expect(repo.estimates.last.addressId, 'a4');
    expect(find.byType(OccasionEstimateCard), findsNothing); // ADDRESS_NOT_COVERED: the banner says why
    await _tapAbove(tester, find.text('المنزل'));
    await settle(tester);
    expect(repo.estimates.last.addressId, 'a1');
    await _scrollTo(tester, find.byType(OccasionEstimateCard));
    expect(total('3,025.00'), findsOneWidget); // the fee is flat for every covered address
  });

  testWidgets('quick delivery → pickup → delivery: the late pickup answer never shows', (tester) async {
    final repo = _Repo()..pickupDelay = const Duration(seconds: 1);
    await _pump(tester, repo);
    await tester.pumpAndSettle();
    await _toDate(tester, qty: 2);
    await settle(tester);
    await _tapAbove(tester, find.text(_ar.occPickup));
    await tester.pump(const Duration(milliseconds: 350)); // the pickup estimate is on its way
    await _tapAbove(tester, find.text(_ar.occDelivery));
    await tester.pump(const Duration(milliseconds: 350));
    await tester.pump(const Duration(seconds: 2)); // the pickup answer lands last
    await tester.pumpAndSettle();
    expect(
      repo.estimates.map((e) => e.fulfilment),
      containsAllInOrder([
        OccasionFulfilment.pickup,
        OccasionFulfilment.delivery,
      ]),
    );
    await _scrollTo(tester, find.byType(OccasionEstimateCard));
    expect(total('3,025.00'), findsOneWidget);
    expect(total('3,000.00'), findsOneWidget); // only the line row, not a pickup total
  });

  testWidgets('6 carcasses: the review note instead of a final deposit and balance', (tester) async {
    await _pump(tester, _Repo());
    await tester.pumpAndSettle();
    await _toLines(tester, qty: 6);
    await _scrollTo(tester, find.text(_ar.occReviewCarcasses));
    final card = find.byType(OccasionEstimateCard);
    expect(find.descendant(of: card, matching: find.text(_ar.occReviewCarcasses)), findsOneWidget);
    expect(find.descendant(of: card, matching: find.text(_ar.occQuoteNote)), findsOneWidget);
    expect(find.descendant(of: card, matching: find.text(_ar.occDepositAtAccept(30))), findsNothing);
    expect(find.descendant(of: card, matching: find.text(_ar.occBalance)), findsNothing);
  });

  testWidgets('a changed line clears the old estimate while the new one loads', (tester) async {
    await _pump(tester, _Repo());
    await tester.pumpAndSettle();
    await _toLines(tester, qty: 2);
    await tester.tap(find.byIcon(JIcons.plus).at(1));
    await tester.pump();
    final card = find.byType(OccasionEstimateCard);
    expect(find.descendant(of: card, matching: find.text('3,025.00 ${_ar.currency}')), findsNothing);
    expect(find.descendant(of: card, matching: find.byType(JSkeletonRow)), findsOneWidget);
    await tester.pump(const Duration(milliseconds: 350));
    await tester.pumpAndSettle();
    expect(
      find.descendant(of: card, matching: find.text('4,525.00 ${_ar.currency}')),
      findsOneWidget,
    ); // 3 × 1,500 + 25
  });

  testWidgets('submit opens the detail; a double tap submits once', (tester) async {
    final repo = _Repo();
    await _pump(tester, repo);
    await tester.pumpAndSettle();
    await _toDate(tester);
    await _pickDay(tester, '13');
    await tester.tap(_button(_ar.occSubmit));
    await tester.tap(_button(_ar.occSubmit), warnIfMissed: false);
    await tester.pumpAndSettle();
    expect(repo.submits, 1);
    expect(find.text('route:/occasions/oc-1042'), findsOneWidget);
  });

  testWidgets('DAY_FULL shows its toast; a retry of the same body keeps the key', (tester) async {
    final repo = _Repo(submitError: const ApiError(code: 'DAY_FULL'));
    await _pump(tester, repo);
    await tester.pumpAndSettle();
    await _toDate(tester);
    await _pickDay(tester, '13');
    await tester.tap(_button(_ar.occSubmit));
    await tester.pumpAndSettle();
    expect(find.text(_ar.occErrDayFull), findsOneWidget);
    await tester.pump(const Duration(seconds: 4)); // the toast goes
    await tester.pumpAndSettle();
    // The day is cleared and asked again.
    expect(find.text(_ar.occChooseDayFirst), findsOneWidget);
    await _pickDay(tester, '13');
    await tester.tap(_button(_ar.occSubmit));
    await tester.pumpAndSettle();
    expect(repo.keys, hasLength(2));
    expect(repo.keys.first, isNotNull);
    expect(repo.keys.last, repo.keys.first);
  });

  testWidgets('nothing overflows at text scale 1.3, in Arabic', (tester) async {
    tester.platformDispatcher.textScaleFactorTestValue = 1.3;
    addTearDown(tester.platformDispatcher.clearTextScaleFactorTestValue);
    await _pump(tester, _Repo());
    await tester.pumpAndSettle();
    await _toLines(tester, qty: 2);
    await _scrollTo(tester, find.text(_ar.occEstimate));
    expect(tester.takeException(), isNull);
    await _toDateFromLines(tester);
    await _pickDay(tester, '13');
    await _scrollTo(tester, find.byType(OccasionEstimateCard));
    expect(tester.takeException(), isNull);
  });
}
