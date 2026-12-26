import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/widgets/j_tabs.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import '../../helpers/golden_fonts.dart';
import '../../helpers/pump_app.dart';

Future<void> _pump(WidgetTester t, List<String> labels, TextDirection dir, {double width = 390}) async {
  t.view.physicalSize = Size(width, 800);
  t.view.devicePixelRatio = 1;
  addTearDown(t.view.reset);
  await t.pumpWidget(
    MaterialApp(
      home: Directionality(
        textDirection: dir,
        child: Scaffold(
          body: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 16),
            child: JTabs(labels: labels, selected: 0, onSelected: (_) {}),
          ),
        ),
      ),
    ),
  );
}

/// Every label whole and on screen, with nothing to scroll sideways.
void expectTabsFit(WidgetTester t, double width) {
  for (final e in find.descendant(of: find.byType(JTabs), matching: find.byType(Scrollable)).evaluate()) {
    expect((e as StatefulElement).state, isA<ScrollableState>().having((s) => s.position.maxScrollExtent, 'max', 0));
  }
  for (final e in find.descendant(of: find.byType(JTabs), matching: find.byType(RichText)).evaluate()) {
    final p = e.renderObject! as RenderParagraph;
    expect(p.didExceedMaxLines, isFalse, reason: p.text.toPlainText());
    final r = t.getRect(find.byWidget(e.widget));
    expect(r.left >= 0 && r.right <= width, isTrue, reason: '${p.text.toPlainText()} at $r');
  }
}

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

  group('with the bundled fonts (F-9)', () {
    setUpAll(loadGoldenFonts);
    // «إعلاناتي» with counts: wider than the hugging tabs allow at 390pt (F-9).
    const ar = ['منشورة (12)', 'متوقفة (1)', 'منتهية (3)', 'محذوفة (1)'];
    const en = ['Live (12)', 'Paused (1)', 'Expired (3)', 'Removed (1)'];

    testWidgets('tabs that would overflow share the width by text, every label whole (AR)', (t) async {
      await _pump(t, ar, TextDirection.rtl);
      expectTabsFit(t, 390);
    });

    testWidgets('tabs that would overflow share the width by text, every label whole (EN)', (t) async {
      await _pump(t, en, TextDirection.ltr);
      expectTabsFit(t, 390);
    });

    testWidgets('text alone wider than the screen still scrolls sideways', (t) async {
      await _pump(t, List.filled(6, 'A very long tab label'), TextDirection.ltr);
      expect(find.descendant(of: find.byType(JTabs), matching: find.byType(Scrollable)), findsOneWidget);
    });

    testWidgets('a tap selects the tab', (t) async {
      int? picked;
      await t.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: JTabs(labels: en, selected: 0, onSelected: (i) => picked = i),
          ),
        ),
      );
      await t.tap(find.text('Expired (3)'));
      expect(picked, 2);
    });
  });
}
