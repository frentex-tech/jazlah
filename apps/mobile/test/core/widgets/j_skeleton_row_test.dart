import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/widgets/widgets.dart';

void main() {
  // QA F-6: inside a card on a 320pt screen the row has ~230pt; 64 + 12 + 160 used to overflow.
  testWidgets('fits a narrow card without overflow', (t) async {
    await t.pumpWidget(
      const MaterialApp(
        home: Center(child: SizedBox(width: 230, child: JSkeletonRow())),
      ),
    );
    expect(t.takeException(), isNull);
  });

  testWidgets('feed 96/3-bar variant fits a narrow card without overflow', (t) async {
    await t.pumpWidget(
      const MaterialApp(
        home: Center(
          child: SizedBox(
            width: 230,
            child: JSkeletonRow(thumb: 96, bars: [180, 140, 100], crossAxisAlignment: CrossAxisAlignment.start),
          ),
        ),
      ),
    );
    expect(t.takeException(), isNull);
  });
}
