import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

/// Whether a text field on the screen holds the focus — the keyboard's visibility proxy in tests.
/// After an unfocus the primary focus falls back to a scope, never to null, so a test asks this instead.
bool anyFieldFocused(WidgetTester t) =>
    t.widgetList<EditableText>(find.byType(EditableText)).any((e) => e.focusNode.hasFocus);
