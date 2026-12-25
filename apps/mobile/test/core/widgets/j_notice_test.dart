import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/widgets/j_notice.dart';

import '../../helpers/pump_app.dart';

void main() {
  testWidgets('renders the text', (tester) async {
    await tester.pumpApp(const JNotice('سبب الرفض: الصور غير واضحة.'));
    expect(find.text('سبب الرفض: الصور غير واضحة.'), findsOneWidget);
    expect(find.byType(OutlinedButton), findsNothing);
  });

  testWidgets('the action calls back', (tester) async {
    var taps = 0;
    await tester.pumpApp(JNotice('قمت بحظر هذا البائع.', actionLabel: 'إلغاء الحظر', onAction: () => taps++));
    await tester.tap(find.text('إلغاء الحظر'));
    expect(taps, 1);
  });

  testWidgets('long Arabic text with an action fits 320 wide', (tester) async {
    await tester.binding.setSurfaceSize(const Size(320, 600));
    addTearDown(() => tester.binding.setSurfaceSize(null));
    await tester.pumpApp(
      JNotice(
        'قمت بحظر هذا البائع، ولا يمكنك مراسلته أو الاتصال به حتى تلغي الحظر من صفحة الإعلان أو من إعدادات الحساب.',
        actionLabel: 'إلغاء الحظر',
        onAction: () {},
      ),
    );
    expect(tester.takeException(), isNull);
  });
}
