import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/widgets/widgets.dart';

void main() {
  const icons = {
    JEmptyStateKind.feed: JIcons.grains,
    JEmptyStateKind.buyRequests: JIcons.shoppingCartSimple,
    JEmptyStateKind.removed: JIcons.prohibit,
    JEmptyStateKind.pending: JIcons.hourglass,
    JEmptyStateKind.rejected: JIcons.xCircle,
    JEmptyStateKind.chats: JIcons.chatsCircle,
    JEmptyStateKind.chat: JIcons.chatCircleText,
  };

  for (final MapEntry(key: kind, value: icon) in icons.entries) {
    testWidgets('$kind: its icon and a secondary action', (t) async {
      await t.pumpWidget(
        MaterialApp(
          home: Scaffold(
            body: JEmptyState(kind: kind, title: 't', body: 'b', actionLabel: 'a', onAction: () {}),
          ),
        ),
      );
      expect(find.byIcon(icon), findsOneWidget);
      expect(t.widget<JButton>(find.byType(JButton)).variant, JButtonVariant.secondary);
    });
  }
}
