import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/occasions/data/occasions_repository.dart';
import 'package:jazlah/features/occasions/domain/occasion.dart';
import 'package:jazlah/features/occasions/presentation/occasions_list_screen.dart';
import 'package:jazlah/features/occasions/presentation/occasions_providers.dart';

import '../../helpers/pump_screen.dart';

void main() {
  Future<ProviderContainer> pump(WidgetTester tester, MockOccasionsRepository repo) async {
    final c = await tester.pumpScreen(
      const OccasionsListScreen(),
      overrides: [occasionsRepositoryProvider.overrideWithValue(repo)],
    );
    await tester.pumpAndSettle();
    return c;
  }

  final list = find.byType(Scrollable).last;
  Future<void> scrollTo(WidgetTester tester, String text) async {
    await tester.scrollUntilVisible(find.text(text), 400, scrollable: list);
    await tester.pumpAndSettle();
  }

  Future<void> toTop(WidgetTester tester) async {
    await tester.scrollUntilVisible(find.text('طلب OC-1086'), -400, scrollable: list);
    await tester.drag(list, const Offset(0, 300));
    await tester.pumpAndSettle();
  }

  // 45 requests, newest first: OC-1086 … OC-1042.
  List<String> shown(ProviderContainer c) => [for (final o in c.read(occasionsListProvider).value!.items) o.number];
  List<String> numbers(int from, int to) => [for (var n = from; n >= to; n--) 'OC-$n'];

  testWidgets('lists the seeded quoted Ex A with its status and total, and opens it', (tester) async {
    await pump(tester, MockOccasionsRepository(delay: Duration.zero));

    expect(find.text('مناسباتي'), findsOneWidget);
    expect(find.text('طلب OC-1042'), findsOneWidget);
    expect(find.text('أُرسل العرض'), findsOneWidget);
    expect(find.text('3,025.00 ر.س'), findsOneWidget);
    expect(find.text('قبول العرض'), findsOneWidget); // the next action hint

    await tester.tap(find.text('طلب OC-1042'));
    await tester.pumpAndSettle();
    expect(find.text('route:/occasions/oc-1042'), findsOneWidget);
  });

  testWidgets('empty: says so and offers a new request', (tester) async {
    await pump(tester, MockOccasionsRepository(delay: Duration.zero, seed: false));

    expect(find.text('لا توجد مناسبات بعد'), findsOneWidget);
    await tester.tap(find.text('اطلب مناسبة'));
    await tester.pumpAndSettle();
    expect(find.text('route:/services/occasions/new'), findsOneWidget);
  });

  testWidgets('error: retry reads the list again', (tester) async {
    final repo = _FailingOnce(delay: Duration.zero);
    await pump(tester, repo);

    expect(find.text('تعذّر تحميل مناسباتك'), findsOneWidget);
    await tester.tap(find.byType(JButton));
    await tester.pumpAndSettle();
    expect(find.text('أُرسل العرض'), findsOneWidget);
  });

  group('paging (45 requests, 20 a page)', () {
    testWidgets('scrolling loads 21–40 then 41–45, no repeats, and stops at the end', (tester) async {
      final repo = _Counting();
      final c = await pump(tester, repo);
      expect(shown(c), numbers(1086, 1067));
      expect(repo.cursors, [null]);

      await scrollTo(tester, 'طلب OC-1067');
      expect(shown(c), numbers(1086, 1047));
      await scrollTo(tester, 'طلب OC-1042');
      expect(shown(c), numbers(1086, 1042));
      expect(repo.cursors, hasLength(3));
      expect(repo.cursors.toSet(), hasLength(3));

      await tester.fling(list, const Offset(0, -2000), 3000);
      await tester.pumpAndSettle();
      expect(repo.cursors, hasLength(3)); // nextCursor null: no more requests
      expect(find.byType(CircularProgressIndicator), findsNothing);
    });

    testWidgets('a failing next page keeps the loaded items and offers retry, which appends', (tester) async {
      final repo = _Counting(failCall: 2);
      final c = await pump(tester, repo);

      await scrollTo(tester, 'تعذّر تحميل المزيد.');
      expect(shown(c), numbers(1086, 1067));
      expect(find.text('طلب OC-1067'), findsOneWidget);
      await tester.fling(list, const Offset(0, -500), 1000);
      await tester.pumpAndSettle();
      expect(repo.cursors, hasLength(2)); // no automatic retry on scroll

      await tester.tap(find.widgetWithText(TextButton, 'إعادة المحاولة'));
      await tester.pumpAndSettle();
      expect(shown(c), numbers(1086, 1047));
      expect(find.text('تعذّر تحميل المزيد.'), findsNothing);
    });

    testWidgets('pull to refresh starts over at the first page', (tester) async {
      final repo = _Counting();
      final c = await pump(tester, repo);
      await scrollTo(tester, 'طلب OC-1067');
      expect(shown(c), hasLength(40));

      await toTop(tester);
      await tester.fling(list, const Offset(0, 400), 1000);
      await tester.pumpAndSettle();
      expect(shown(c), numbers(1086, 1067));
      expect(repo.cursors.last, isNull);
    });

    testWidgets('invalidating after an action (wizard, detail) refreshes to the first page', (tester) async {
      final repo = _Counting();
      final c = await pump(tester, repo);
      await scrollTo(tester, 'طلب OC-1067');
      expect(shown(c), hasLength(40));

      await toTop(tester); // at the bottom, the refreshed list would rightly load its next page at once
      await repo.cancel('oc-1086', reason: 'x');
      c.invalidate(occasionsListProvider);
      await tester.pumpAndSettle();
      expect(shown(c), numbers(1086, 1067));
      expect(repo.cursors.last, isNull);
      expect(find.text('ملغي'), findsOneWidget);
    });
  });
}

class _Counting extends MockOccasionsRepository {
  _Counting({this.failCall}) : super(delay: Duration.zero, seedCount: 45);

  /// The 1-based call to [list] that fails once.
  final int? failCall;
  final cursors = <String?>[];
  var _failed = false;

  @override
  Future<OccasionPage> list({String? cursor}) async {
    cursors.add(cursor);
    if (cursors.length == failCall && !_failed) {
      _failed = true;
      throw Exception('offline');
    }
    return super.list(cursor: cursor);
  }
}

class _FailingOnce extends MockOccasionsRepository {
  _FailingOnce({super.delay});

  var _failed = false;

  @override
  Future<OccasionPage> list({String? cursor}) async {
    if (!_failed) {
      _failed = true;
      throw Exception('offline');
    }
    return super.list(cursor: cursor);
  }
}
