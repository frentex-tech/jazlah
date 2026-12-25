import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/adha/data/adha_repository.dart';
import 'package:jazlah/features/adha/domain/adha.dart';
import 'package:jazlah/features/adha/presentation/adha_day_screen.dart';
import 'package:jazlah/features/adha/presentation/adha_providers.dart';
import 'package:jazlah/features/adha/presentation/adha_selection.dart';
import 'package:jazlah/features/adha/presentation/adha_widgets.dart';
import 'package:jazlah/features/product/data/mock_product_repository.dart';

import '../../helpers/pump_screen.dart';

const _naimi = 'p-falah-adha-naimi';

/// Answers [days] (or fails while [fail]) instead of the mock's.
class _Repo extends MockAdhaRepository {
  _Repo({this.answer, this.fail = false}) : super(delay: Duration.zero);

  final AdhaVendorDays? answer;
  bool fail;

  @override
  Future<AdhaVendorDays> days({required String vendorId, String? productId}) => fail
      ? Future.error(const ApiError(code: 'UNKNOWN'))
      : answer == null
      ? super.days(vendorId: vendorId, productId: productId)
      : Future.value(answer);
}

void main() {
  Future<ProviderContainer> pump(WidgetTester t, {AdhaRepository? repo}) async {
    final c = await t.pumpPushed(
      const AdhaDayScreen(vendorId: MockAdhaRepository.vendorId, productId: _naimi),
      flags: const {Feature.adha},
      overrides: [adhaRepositoryProvider.overrideWithValue(repo ?? MockAdhaRepository(delay: Duration.zero))],
    );
    await t.pump();
    return c;
  }

  Finder option(String title) => find.ancestor(of: find.text(title), matching: find.byType(AdhaOption));
  AdhaOption optionOf(WidgetTester t, String title) => t.widget<AdhaOption>(option(title));
  JButton next(WidgetTester t) => t.widget<JButton>(find.widgetWithText(JButton, 'متابعة'));
  Future<void> tap(WidgetTester t, String text) async {
    await t.scrollUntilVisible(find.text(text), 200, scrollable: find.byType(Scrollable).first);
    await t.tap(find.text(text));
    await t.pump();
  }

  testWidgets('four days with their counts; the full day is disabled; no ISO dates', (t) async {
    await pump(t);
    expect(find.text('متى تريد ذبح أضحيتك؟'), findsOneWidget);
    expect(find.text('يوم العيد · الأحد 16 مايو'), findsOneWidget);
    expect(find.text('10 ذو الحجة · 40 موعدًا متبقيًا'), findsOneWidget);
    expect(find.text('11 ذو الحجة · 12 موعدًا متبقيًا'), findsOneWidget);
    expect(find.text('12 ذو الحجة · مكتمل'), findsOneWidget);
    expect(find.text('13 ذو الحجة · 40 موعدًا متبقيًا'), findsOneWidget);
    expect(optionOf(t, 'ثاني أيام التشريق · الثلاثاء 18 مايو').onTap, isNull);
    expect(find.text('تتأكد الأيام بعد رؤية الهلال'), findsOneWidget);
    expect(find.textContaining(RegExp(r'\d{4}-\d{2}-\d{2}')), findsNothing);
    expect(next(t).onPressed, isNull);
  });

  testWidgets('Eid day: its slots, «مفروم» disabled with the reason; «متابعة» only after day + slot + cut', (t) async {
    final c = await pump(t);
    await tap(t, 'يوم العيد · الأحد 16 مايو');
    // The morning is full (§3.2): disabled; the afternoon, the only open slot, is picked.
    expect(t.widget<JChip>(find.widgetWithText(JChip, 'من 7:00 ص إلى 11:00 ص · مكتمل')).onTap, isNull);
    expect(t.widget<JChip>(find.widgetWithText(JChip, 'من 1:00 م إلى 5:00 م')).selected, isTrue);
    await t.scrollUntilVisible(find.text('مفروم ومقطّع صغير'), 200, scrollable: find.byType(Scrollable).first);
    expect(optionOf(t, 'مفروم ومقطّع صغير').onTap, isNull);
    expect(find.text('هذا التقطيع غير متاح في هذا اليوم'), findsOneWidget);
    expect(next(t).onPressed, isNull);

    expect(next(t).onPressed, isNull, reason: 'no cut yet');
    await tap(t, 'أرباع');
    expect(next(t).onPressed, isNotNull);

    await tap(t, 'متابعة');
    await t.pumpAndSettle();
    expect(find.text('root'), findsOneWidget);
    final s = c.read(adhaSelectionProvider)!;
    expect(
      (s.vendorId, s.productId, s.date, s.slotId, s.slotStart, s.slotEnd, s.cutId),
      (
        MockAdhaRepository.vendorId,
        _naimi,
        '2027-05-16',
        'a1b2c3d4-0000-4000-8000-000000000002',
        '13:00',
        '17:00',
        MockProductRepository.adhaQuarters,
      ),
    );
  });

  testWidgets('a full slot is disabled with «مكتمل» (contract §3.2)', (t) async {
    final answer = AdhaVendorDays.fromJson({
      'vendorId': MockAdhaRepository.vendorId,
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
          'slots': [
            {'id': 's1', 'start': '07:00', 'end': '11:00', 'capacity': 30, 'remaining': 0, 'isAvailable': false},
            {'id': 's2', 'start': '13:00', 'end': '17:00', 'capacity': 20, 'remaining': 12, 'isAvailable': true},
          ],
          'cuts': <Object>[],
        },
      ],
    });
    await pump(t, repo: _Repo(answer: answer));
    await tap(t, 'يوم العيد · الأحد 16 مايو');
    expect(t.widget<JChip>(find.widgetWithText(JChip, 'من 7:00 ص إلى 11:00 ص · مكتمل')).onTap, isNull);
    // The only open slot is picked; no cuts on this day, so it can continue.
    expect(t.widget<JChip>(find.widgetWithText(JChip, 'من 1:00 م إلى 5:00 م')).selected, isTrue);
    expect(next(t).onPressed, isNotNull);
  });

  testWidgets('no days yet: «لم تُعلن الأيام بعد» without «ذكّرني»', (t) async {
    await pump(
      t,
      repo: _Repo(
        answer: const AdhaVendorDays(vendorId: MockAdhaRepository.vendorId, phase: AdhaPhase.early, days: []),
      ),
    );
    expect(find.text('لم تُعلن الأيام بعد'), findsOneWidget);
    expect(find.text('ذكّرني'), findsNothing);
    expect(find.text('متابعة'), findsNothing);
  });

  testWidgets('a failed load: the error with a retry', (t) async {
    final repo = _Repo(fail: true);
    await pump(t, repo: repo);
    expect(find.text('تعذّر تحميل الأيام'), findsOneWidget);
    repo.fail = false;
    await tap(t, 'إعادة المحاولة');
    await t.pump();
    expect(find.text('يوم العيد · الأحد 16 مايو'), findsOneWidget);
  });
}
