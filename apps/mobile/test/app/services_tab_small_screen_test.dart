import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/app/shell/main_shell.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/j_empty_state.dart';
import 'package:jazlah/features/adha/data/adha_repository.dart';
import 'package:jazlah/features/adha/presentation/adha_providers.dart';

import '../helpers/catalog_fakes.dart';
import '../helpers/pump_screen.dart';

// QA U-2: with every service on, the cards left the "coming soon" state too little room on a small phone (RenderFlex
// overflow in JEmptyState). The tab scrolls now.
void main() {
  testWidgets('every service on, 320×568 in Arabic: no overflow, and "coming soon" scrolls into view', (t) async {
    await t.pumpScreen(
      const ServicesTab(),
      flags: {Feature.occasions, Feature.kitchens, Feature.charity, Feature.adha},
      overrides: [
        ...catalogOverrides(FakeCatalog()),
        adhaRepositoryProvider.overrideWithValue(MockAdhaRepository(delay: Duration.zero)),
      ],
    );
    t.view.physicalSize = const Size(320, 568);
    for (var i = 0; i < 3; i++) {
      await t.pump(const Duration(seconds: 1));
    }

    expect(t.takeException(), isNull);
    expect(find.text('موسم الأضحى'), findsOneWidget);
    await t.scrollUntilVisible(find.byType(JEmptyState), 200, scrollable: find.byType(Scrollable).first);
    expect(t.takeException(), isNull);
  });

  testWidgets('one service on a tall phone: "coming soon" still sits in the room below the card', (t) async {
    await t.pumpScreen(const ServicesTab(), flags: {Feature.kitchens});
    await t.pump(const Duration(seconds: 1));
    final card = t.getRect(find.byType(CookedDishesServiceCard));
    final empty = t.getRect(find.byType(JEmptyState));
    expect(empty.top, greaterThan(card.bottom + 100));
    expect(empty.bottom, lessThanOrEqualTo(844));
  });
}
