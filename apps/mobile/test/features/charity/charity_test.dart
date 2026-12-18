import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/app/shell/main_shell.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/charity/data/charity_repository.dart';
import 'package:jazlah/features/charity/domain/charity.dart';
import 'package:jazlah/features/charity/presentation/charity_providers.dart';
import 'package:jazlah/features/charity/presentation/charity_screens.dart';

import '../../helpers/pump_screen.dart';

const Set<Feature> _on = {Feature.charity};

void main() {
  late MockCharityRepository repo;
  List<dynamic> overrides() {
    repo = MockCharityRepository(now: () => DateTime.utc(2026, 12, 14, 9), delay: Duration.zero);
    return [charityRepositoryProvider.overrideWithValue(repo)];
  }

  group('Services tab', () {
    testWidgets('build 4 «coming soon» while the flag is off', (t) async {
      await t.pumpScreen(const ServicesTab(), overrides: overrides());
      await t.pumpAndSettle();
      expect(find.text('سهم الخير'), findsNothing);
    });

    testWidgets('the Sahm Al-Khair card with the open batch, opening the section', (t) async {
      await t.pumpScreen(const ServicesTab(), overrides: overrides(), flags: _on);
      await t.pumpAndSettle();
      expect(find.text('صدقة جارية · باقي 2 في الدفعة 124'), findsOneWidget);
      await t.tap(find.text('سهم الخير'));
      await t.pumpAndSettle();
      expect(find.text('route:/charity'), findsOneWidget);
    });
  });

  testWidgets('home: the open batch from the API and how it works', (t) async {
    await t.pumpScreen(const CharityScreen(), overrides: overrides(), flags: _on);
    await t.pumpAndSettle();
    expect(find.text('حاشي صدقة · الدفعة 124'), findsOneWidget);
    expect(find.text('5 من 7 أسهم'), findsOneWidget);
    expect(find.text('باقي سهمان'), findsOneWidget);
    await t.tap(find.text('ساهم بسهم · 1,200.00 ر.س'));
    await t.pumpAndSettle();
    expect(find.text('route:/charity/choose'), findsOneWidget);
  });

  testWidgets('home: no open batch', (t) async {
    final o = overrides();
    await repo.contribute(sacrificeId: 's-124', shares: 2, intention: CharityIntention.self);
    await t.pumpScreen(const CharityScreen(), overrides: o, flags: _on);
    await t.pumpAndSettle();
    expect(find.text('لا توجد دفعة مفتوحة الآن'), findsOneWidget);
  });

  testWidgets('choose: shares stop at what is left in the batch', (t) async {
    await t.pumpScreen(const CharityChooseScreen(), overrides: overrides(), flags: _on);
    await t.pumpAndSettle();
    expect(find.text('التالي · 1,200.00 ر.س'), findsOneWidget);
    await t.tap(find.bySemanticsLabel('سهم أكثر'));
    await t.pump();
    expect(find.text('التالي · 2,400.00 ر.س'), findsOneWidget);
    await t.tap(find.bySemanticsLabel('سهم أكثر'));
    await t.pump();
    expect(find.text('التالي · 2,400.00 ر.س'), findsOneWidget, reason: 'only 2 shares are left');
    await t.tap(find.text('التالي · 2,400.00 ر.س'));
    await t.pumpAndSettle();
    expect(find.text('route:/charity/intention'), findsOneWidget);
  });

  testWidgets('intention: a name of 2+ letters is needed except for oneself; paying opens done', (t) async {
    final o = overrides();
    final open = (await repo.openSacrifices()).first;
    await t.pumpScreen(
      CharityIntentionScreen(choice: CharityChoice(open, 1)),
      overrides: o,
      flags: _on,
    );
    await t.pumpAndSettle();
    await t.tap(find.text('ادفع 1,200.00 ر.س'));
    await t.pump();
    expect(await repo.mine(), hasLength(1), reason: 'no name yet: nothing paid');
    await t.enterText(find.byType(EditableText).first, 'ع');
    await t.pump();
    expect(find.text('الاسم من حرفين على الأقل'), findsOneWidget);
    await t.enterText(find.byType(EditableText).first, 'عبدالله ونورة المطيري');
    await t.pump();
    await t.tap(find.text('ادفع 1,200.00 ر.س'));
    await t.pumpAndSettle();
    expect(find.text('route:/charity/done'), findsOneWidget);
    final paid = (await repo.mine()).first;
    expect(paid.onBehalfOf, 'عبدالله ونورة المطيري');
    expect(paid.intention, CharityIntention.onBehalf);
    expect((await repo.openSacrifices()).first.remainingShares, 1);
  });

  testWidgets('intention: for oneself pays without a name', (t) async {
    final o = overrides();
    final open = (await repo.openSacrifices()).first;
    await t.pumpScreen(
      CharityIntentionScreen(choice: CharityChoice(open, 1)),
      overrides: o,
      flags: _on,
    );
    await t.pumpAndSettle();
    await t.tap(find.text('عن نفسي'));
    await t.pump();
    await t.tap(find.text('ادفع 1,200.00 ر.س'));
    await t.pumpAndSettle();
    final paid = (await repo.mine()).first;
    expect(paid.intention, CharityIntention.self);
    expect(paid.onBehalfOf, isNull);
  });

  testWidgets('intention: a batch that filled meanwhile says so', (t) async {
    final o = overrides();
    final open = (await repo.openSacrifices()).first;
    await repo.contribute(sacrificeId: open.id, shares: 2, intention: CharityIntention.self);
    await t.pumpScreen(
      CharityIntentionScreen(choice: CharityChoice(open, 1)),
      overrides: o,
      flags: _on,
    );
    await t.pumpAndSettle();
    await t.tap(find.text('عن نفسي'));
    await t.pump();
    await t.tap(find.text('ادفع 1,200.00 ر.س'));
    await t.pump();
    expect(find.text('اكتملت أسهم هذه الدفعة. اختر من جديد.'), findsOneWidget);
    await t.pumpAndSettle(const Duration(seconds: 5));
  });

  testWidgets('done: the record of the contribution', (t) async {
    final o = overrides();
    final c = await repo.contribute(
      sacrificeId: 's-124',
      shares: 1,
      intention: CharityIntention.onBehalf,
      onBehalfOf: 'عبدالله',
    );
    await t.pumpScreen(
      CharityDoneScreen(contribution: c),
      overrides: o,
      flags: _on,
    );
    await t.pumpAndSettle();
    expect(find.text('تقبّل الله منك'), findsOneWidget);
    expect(find.text('سُجّل سهمك في حاشي صدقة · الدفعة 124'), findsOneWidget);
    expect(find.text('عبدالله'), findsOneWidget);
    expect(find.text('1,200.00 ر.س'), findsOneWidget);
    await t.tap(find.text('صدقاتي والتوثيق'));
    await t.pumpAndSettle();
    expect(find.text('route:/account/charity'), findsOneWidget);
  });

  testWidgets('my charity: totals, the waiting share and the executed one with its proof', (t) async {
    final o = overrides();
    await repo.contribute(sacrificeId: 's-124', shares: 1, intention: CharityIntention.onBehalf, onBehalfOf: 'محمد');
    await t.pumpScreen(const MyCharityScreen(), overrides: o, flags: _on);
    await t.pumpAndSettle();
    expect(find.text('2,400.00'), findsOneWidget);
    expect(find.text('بانتظار الذبح'), findsOneWidget);
    expect(find.text('بانتظار اكتمال الأسهم · باقي سهم واحد'), findsOneWidget);
    await t.drag(find.byType(Scrollable).first, const Offset(0, -500));
    await t.pumpAndSettle();
    expect(find.text('تم الذبح'), findsOneWidget);
    expect(find.bySemanticsLabel(RegExp('مشاهدة فيديو الذبح')), findsOneWidget);
  });

  testWidgets('my charity: empty', (t) async {
    await t.pumpScreen(
      const MyCharityScreen(),
      overrides: [myContributionsProvider.overrideWith((_) async => const <Contribution>[])],
      flags: _on,
    );
    await t.pumpAndSettle();
    expect(find.text('لا توجد صدقات بعد'), findsOneWidget);
  });

  test('the mock refuses more shares than the batch has left', () async {
    final r = MockCharityRepository(delay: Duration.zero);
    await expectLater(
      r.contribute(sacrificeId: 's-124', shares: 3, intention: CharityIntention.self),
      throwsA(isA<ApiError>().having((e) => e.code, 'code', 'CHARITY_SHARES_UNAVAILABLE')),
    );
  });
}
