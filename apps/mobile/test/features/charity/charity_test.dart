import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/app/shell/main_shell.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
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

  testWidgets('home: the batch progress, impact and how it works', (t) async {
    await t.pumpScreen(const CharityScreen(), overrides: overrides(), flags: _on);
    await t.pumpAndSettle();
    expect(find.text('حاشي صدقة · الدفعة 124'), findsOneWidget);
    expect(find.text('5 من 7 أسهم'), findsOneWidget);
    expect(find.text('باقي سهمان'), findsOneWidget);
    expect(find.text('1,240'), findsOneWidget);
    await t.tap(find.text('ساهم بسهم · 520.00 ر.س'));
    await t.pumpAndSettle();
    expect(find.text('route:/charity/choose'), findsOneWidget);
  });

  testWidgets('choose: shares stop at what is left in the batch; a sheep is a whole animal', (t) async {
    await t.pumpScreen(const CharityChooseScreen(), overrides: overrides(), flags: _on);
    await t.pumpAndSettle();
    expect(find.text('سبع حاشي'), findsOneWidget);
    expect(find.text('التالي · 520.00 ر.س'), findsOneWidget);
    await t.tap(find.bySemanticsLabel('سهم أكثر'));
    await t.pump();
    expect(find.text('التالي · 1,040.00 ر.س'), findsOneWidget);
    await t.tap(find.bySemanticsLabel('سهم أكثر'));
    await t.pump();
    expect(find.text('التالي · 1,040.00 ر.س'), findsOneWidget, reason: 'only 2 shares are left');
    await t.tap(find.text('ذبيحة غنم كاملة'));
    await t.pump();
    expect(find.text('التالي · 1,150.00 ر.س'), findsOneWidget);
    await t.tap(find.text('التالي · 1,150.00 ر.س'));
    await t.pumpAndSettle();
    expect(find.text('route:/charity/intention'), findsOneWidget);
  });

  testWidgets('intention: a name is needed except for oneself; paying records it and opens done', (t) async {
    final o = overrides();
    final option = (await repo.home()).featured!;
    await t.pumpScreen(
      CharityIntentionScreen(choice: CharityChoice(option, 1)),
      overrides: o,
      flags: _on,
    );
    await t.pumpAndSettle();
    expect(find.text('نقاط تكسبها'), findsNothing, reason: 'the loyalty flag is off');
    await t.tap(find.text('ادفع 520.00 ر.س'));
    await t.pump();
    expect((await repo.mine()).items, hasLength(1), reason: 'no name yet: nothing paid');
    await t.enterText(find.byType(EditableText).first, 'عبدالله ونورة المطيري');
    await t.pump();
    await t.tap(find.text('ادفع 520.00 ر.س'));
    await t.pumpAndSettle();
    expect(find.text('route:/charity/done'), findsOneWidget);
    final paid = (await repo.mine()).items.first;
    expect(paid.onBehalfOf, 'عبدالله ونورة المطيري');
    expect(paid.intention, CharityIntention.parents);
    expect(paid.wantsProof, isTrue);
    expect((await repo.home()).featured!.batch!.sharesLeft, 1);
  });

  testWidgets('intention: for oneself pays without a name; points show with loyalty', (t) async {
    final o = overrides();
    final option = (await repo.home()).featured!;
    await t.pumpScreen(
      CharityIntentionScreen(choice: CharityChoice(option, 1)),
      overrides: o,
      flags: {Feature.charity, Feature.loyalty},
    );
    await t.pumpAndSettle();
    expect(find.text('+20 نقطة'), findsOneWidget);
    await t.tap(find.text('عن نفسي'));
    await t.pump();
    await t.tap(find.text('ادفع 520.00 ر.س'));
    await t.pumpAndSettle();
    expect((await repo.mine()).items.first.onBehalfOf, isNull);
  });

  testWidgets('done: the record of the contribution and the points earned', (t) async {
    final c = Contribution(
      id: 'c',
      kind: CharityKind.camelShare,
      name: const LocalizedText('حاشي صدقة', 'Charity camel'),
      shares: 1,
      amountHalalas: 52000,
      intention: CharityIntention.parents,
      onBehalfOf: 'عبدالله',
      status: ContributionStatus.awaitingSlaughter,
      createdAt: DateTime.utc(2026, 12, 14),
      batchNumber: 124,
      slaughterDate: '2026-12-17',
      wantsProof: true,
      pointsEarned: 20,
    );
    await t.pumpScreen(CharityDoneScreen(contribution: c), flags: {Feature.charity, Feature.loyalty});
    await t.pumpAndSettle();
    expect(find.text('تقبّل الله منك'), findsOneWidget);
    expect(find.text('سُجّل سهمك في حاشي صدقة · الدفعة 124'), findsOneWidget);
    expect(find.text('عبدالله'), findsOneWidget);
    expect(find.text('فيديو + إشعار خلال 24 ساعة'), findsOneWidget);
    expect(find.text('كسبت 20 نقطة'), findsOneWidget);
    await t.tap(find.text('صدقاتي والتوثيق'));
    await t.pumpAndSettle();
    expect(find.text('route:/account/charity'), findsOneWidget);
  });

  testWidgets('my charity: totals, the waiting share and the distributed one with its video', (t) async {
    final o = overrides();
    await repo.contribute(
      kind: CharityKind.camelShare,
      shares: 1,
      intention: CharityIntention.deceased,
      wantsProof: true,
      onBehalfOf: 'محمد',
    );
    await t.pumpScreen(const MyCharityScreen(), overrides: o, flags: _on);
    await t.pumpAndSettle();
    expect(find.text('1,040.00'), findsOneWidget);
    expect(find.text('بانتظار الذبح'), findsOneWidget);
    expect(find.text('بانتظار اكتمال الأسهم · باقي سهم واحد'), findsOneWidget);
    await t.drag(find.byType(Scrollable).first, const Offset(0, -500));
    await t.pumpAndSettle();
    expect(find.text('تم التوزيع'), findsOneWidget);
    expect(find.bySemanticsLabel(RegExp('مشاهدة فيديو الذبح')), findsOneWidget);
  });

  test('the mock refuses more shares than the batch has left', () async {
    final r = MockCharityRepository(delay: Duration.zero);
    await expectLater(
      r.contribute(kind: CharityKind.camelShare, shares: 3, intention: CharityIntention.self, wantsProof: false),
      throwsA(anything),
    );
  });
}
