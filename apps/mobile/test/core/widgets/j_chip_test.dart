import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/widgets/widgets.dart';

import '../../helpers/pump_app.dart';

void main() {
  testWidgets('40 px in the layout, a 48 px tap target', (tester) async {
    final handle = tester.ensureSemantics();
    var taps = 0;
    await tester.pumpApp(
      Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const SizedBox(height: 20, width: 200),
            JChip(label: 'الكل', onTap: () => taps++),
            const SizedBox(height: 20),
          ],
        ),
      ),
    );
    final chip = tester.getRect(find.byType(JChip));
    expect(chip.height, 40, reason: 'Figma: the layout does not change');

    await tester.tapAt(chip.topCenter - const Offset(0, 3));
    await tester.tapAt(chip.bottomCenter + const Offset(0, 3));
    expect(taps, 2, reason: 'within 4 px of the chip lands on it');
    await tester.tapAt(chip.topCenter - const Offset(0, 6));
    expect(taps, 2, reason: 'beyond the 48 px target does not');

    expect(tester.getSemantics(find.byType(JChip)).rect.height, greaterThanOrEqualTo(48));
    await expectLater(tester, meetsGuideline(androidTapTargetGuideline));
    await expectLater(tester, meetsGuideline(iOSTapTargetGuideline));
    await expectLater(tester, meetsGuideline(labeledTapTargetGuideline));
    handle.dispose();
  });
}
