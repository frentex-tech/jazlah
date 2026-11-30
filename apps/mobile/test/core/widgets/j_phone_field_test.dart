import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/widgets/widgets.dart';

import '../../helpers/focus.dart';
import '../../helpers/pump_app.dart';

void main() {
  test('masks to 5X XXX XXXX, normalising Arabic digits and dropping prefixes', () {
    expect(JSaudiPhoneFormatter.format('551234567'), '55 123 4567');
    expect(JSaudiPhoneFormatter.format('٥٥١٢٣'), '55 123');
    expect(JSaudiPhoneFormatter.format('+966 55 123 4567'), '55 123 4567');
    expect(JSaudiPhoneFormatter.format('0551234567'), '55 123 4567');
    expect(JSaudiPhoneFormatter.format('5512345678999'), '55 123 4567');
    expect(JSaudiPhoneFormatter.digitsOf('55 123 4567'), '551234567');
  });

  testWidgets('a tap outside releases the focus', (tester) async {
    final controller = TextEditingController();
    addTearDown(controller.dispose);
    await tester.pumpApp(JPhoneField(controller: controller));
    await tester.enterText(find.byType(TextField), '551234567');
    await tester.pump();
    expect(anyFieldFocused(tester), isTrue);
    await tester.tapAt(const Offset(5, 5));
    await tester.pump();
    expect(anyFieldFocused(tester), isFalse);
  });
}
