import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/widgets/widgets.dart';

import '../../helpers/pump_app.dart';

void main() {
  testWidgets('a tap outside the field releases the focus; a tap inside keeps it', (tester) async {
    final controller = TextEditingController();
    addTearDown(controller.dispose);
    await tester.pumpApp(JTextField(controller: controller));
    await tester.enterText(find.byType(TextField), 'نص');
    await tester.pump();
    expect(FocusManager.instance.primaryFocus, isNotNull);

    await tester.tapAt(const Offset(5, 5)); // the Scaffold's corner, far from the field
    await tester.pump();
    expect(FocusManager.instance.primaryFocus, isNull);

    // Tapping the field itself keeps the focus for typing.
    await tester.tap(find.byType(TextField));
    await tester.pump();
    expect(FocusManager.instance.primaryFocus, isNotNull);
  });
}
