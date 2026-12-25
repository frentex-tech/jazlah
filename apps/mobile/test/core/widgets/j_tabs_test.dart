import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/widgets/j_tabs.dart';

import '../../helpers/pump_app.dart';

void main() {
  const labels = ['منشورة (3)', 'قيد المراجعة (1)', 'مرفوضة (1)'];

  testWidgets('tap selects, selected semantics, first tab at the right, fits 320', (tester) async {
    final handle = tester.ensureSemantics();
    int? tapped;
    await tester.pumpApp(
      SizedBox(
        width: 320,
        child: JTabs(labels: labels, selected: 0, onSelected: (i) => tapped = i),
      ),
    );
    expect(tester.takeException(), isNull);

    await tester.tap(find.text(labels[1]));
    expect(tapped, 1);

    expect(
      tester.getSemantics(find.text(labels[0])),
      matchesSemantics(label: labels[0], isButton: true, isSelected: true, hasSelectedState: true, hasTapAction: true),
    );
    expect(
      tester.getSemantics(find.text(labels[2])),
      isSemantics(isButton: true, hasSelectedState: true, isSelected: false),
    );

    final first = tester.getRect(find.text(labels[0]));
    final second = tester.getRect(find.text(labels[1]));
    expect(first.left, greaterThan(second.left), reason: 'RTL: first tab at the start (right)');
    expect(tester.getSize(find.byType(JTabs)).height, 48);

    // 3 Arabic tabs overflow 320, so the row scrolls (no overflow error) and the last tab is reachable.
    await tester.drag(find.byType(JTabs), const Offset(300, 0));
    await tester.pumpAndSettle();
    await tester.tap(find.text(labels[2]));
    expect(tapped, 2);
    await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
    handle.dispose();
  });
}
