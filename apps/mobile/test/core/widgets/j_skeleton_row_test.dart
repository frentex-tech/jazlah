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
}
