import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/occasions/data/occasions_repository.dart';
import 'package:jazlah/features/occasions/domain/occasion.dart';
import 'package:jazlah/features/occasions/presentation/occasions_list_screen.dart';
import 'package:jazlah/features/occasions/presentation/occasions_providers.dart';

import '../../helpers/pump_screen.dart';

void main() {
  Future<void> pump(WidgetTester tester, MockOccasionsRepository repo) async {
    await tester.pumpScreen(
      const OccasionsListScreen(),
      overrides: [occasionsRepositoryProvider.overrideWithValue(repo)],
    );
    await tester.pumpAndSettle();
  }

  testWidgets('lists the seeded quoted Ex A with its status and total, and opens it', (tester) async {
    await pump(tester, MockOccasionsRepository(delay: Duration.zero));

    expect(find.text('مناسباتي'), findsOneWidget);
    expect(find.text('طلب OC-1042'), findsOneWidget);
    expect(find.text('أُرسل العرض'), findsOneWidget);
    expect(find.text('3,025.00 ر.س'), findsOneWidget);
    expect(find.text('قبول العرض'), findsOneWidget); // the next action hint

    await tester.tap(find.text('طلب OC-1042'));
    await tester.pumpAndSettle();
    expect(find.text('route:/occasions/oc-1043'), findsOneWidget);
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
