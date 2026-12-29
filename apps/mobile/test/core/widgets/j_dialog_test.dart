import 'package:flutter/material.dart';
import 'package:flutter/rendering.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/widgets/widgets.dart';

import '../../helpers/golden_fonts.dart';

void main() {
  setUpAll(loadGoldenFonts);

  Future<void> pump(
    WidgetTester t, {
    required String confirm,
    required String cancel,
    required TextDirection dir,
    double width = 402,
    double scale = 1,
    JDialogType type = JDialogType.destructive,
  }) async {
    t.view.physicalSize = Size(width, 874);
    t.view.devicePixelRatio = 1;
    addTearDown(t.view.reset);
    await t.pumpWidget(
      MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(size: Size(width, 874), textScaler: TextScaler.linear(scale)),
          child: Directionality(
            textDirection: dir,
            child: Center(
              child: JDialog(title: 'T', body: 'B', confirmLabel: confirm, cancelLabel: cancel, type: type),
            ),
          ),
        ),
      ),
    );
  }

  bool stacked(WidgetTester t) =>
      t.getTopLeft(find.byType(JButton).last).dy > t.getTopLeft(find.byType(JButton).first).dy;

  void expectNothingCut(WidgetTester t) {
    for (final p in t.renderObjectList<RenderParagraph>(
      find.descendant(of: find.byType(JDialog), matching: find.byType(RichText)),
    )) {
      expect(p.didExceedMaxLines, isFalse, reason: '"${p.text.toPlainText()}" is cut');
    }
  }

  // P5M-1: the visit cancel dialog in English was cut on a 402 pt iPhone («Yes, ca…», «Keep b…»).
  for (final width in [402.0, 320.0]) {
    testWidgets('long labels stack, confirm first, nothing cut (${width.toInt()} wide)', (t) async {
      await pump(t, confirm: 'Yes, cancel', cancel: 'Keep booking', dir: TextDirection.ltr, width: width);
      expect(stacked(t), isTrue);
      expect(find.text('Yes, cancel'), findsOneWidget);
      expect(t.getTopLeft(find.text('Yes, cancel')).dy, lessThan(t.getTopLeft(find.text('Keep booking')).dy));
      expectNothingCut(t);
    });
  }

  testWidgets('short labels stay side by side (Figma)', (t) async {
    await pump(t, confirm: 'إيه، ألغِ', cancel: 'تراجع', dir: TextDirection.rtl);
    expect(stacked(t), isFalse);
    expectNothingCut(t);
  });

  testWidgets('a larger text size stacks instead of cutting', (t) async {
    await pump(t, confirm: 'إيه، ألغِ', cancel: 'تراجع', dir: TextDirection.rtl, scale: 1.6);
    expect(stacked(t), isTrue);
    expectNothingCut(t);
  });

  testWidgets('the red text confirm stacks too when its label is long', (t) async {
    await pump(
      t,
      confirm: 'Delete my account now',
      cancel: 'Keep',
      dir: TextDirection.ltr,
      type: JDialogType.destructiveText,
    );
    expect(
      t.getTopLeft(find.byType(JButton)).dy,
      greaterThan(t.getTopLeft(find.text('Delete my account now')).dy),
    );
    expectNothingCut(t);
  });
}
