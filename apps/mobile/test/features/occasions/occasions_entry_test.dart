import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/shell/main_shell.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/cms/domain/cms.dart';
import 'package:jazlah/features/cms/presentation/cms_link.dart';
import 'package:jazlah/features/home/presentation/home_screen.dart';
import 'package:jazlah/features/notifications/presentation/push_routing.dart';
import 'package:jazlah/features/occasions/presentation/occasions_gate.dart';
import 'package:jazlah/features/profile/domain/customer_profile.dart';
import 'package:jazlah/features/profile/presentation/account_screen.dart';
import 'package:jazlah/features/profile/presentation/profile_providers.dart';

import '../../helpers/catalog_fakes.dart';
import '../../helpers/pump_screen.dart';

const _tile = 'ذبائح المناسبات';
const _mine = 'مناسباتي';
const _unavailable = 'الخدمة غير متاحة حاليًا';

class _SignedIn extends SessionController {
  @override
  SessionStatus build() => SessionStatus.signedIn;
}

void main() {
  Future<void> settle(WidgetTester t) async {
    await t.pump(const Duration(seconds: 1));
    await t.pump(const Duration(seconds: 1));
  }

  group('the Services tab', () {
    testWidgets('all flags off: no Services tab and no occasions tile', (t) async {
      await t.pumpScreen(const MainShell(location: Routes.home, child: SizedBox()));
      await settle(t);
      expect(find.text('الخدمات'), findsNothing);

      await t.pumpScreen(const ServicesTab());
      await settle(t);
      expect(find.text(_tile), findsNothing);
      expect(find.text(_mine), findsNothing);
    });

    testWidgets('occasions only: the tab shows, the tile opens the wizard, no dishes tile', (t) async {
      const on = {Feature.occasions};
      await t.pumpScreen(
        const MainShell(location: Routes.home, child: SizedBox()),
        flags: on,
      );
      await settle(t);
      expect(find.text('الخدمات'), findsOneWidget);

      await t.pumpScreen(const ServicesTab(), flags: on);
      await settle(t);
      expect(find.text('الأطباق الجاهزة'), findsNothing);
      await t.tap(find.text(_tile));
      await settle(t);
      expect(find.text('route:${Routes.occasionNew}'), findsOneWidget);
    });

    testWidgets('«مناسباتي» opens the list', (t) async {
      await t.pumpScreen(const ServicesTab(), flags: {Feature.occasions});
      await settle(t);
      await t.tap(find.text(_mine));
      await settle(t);
      expect(find.text('route:${Routes.occasions}'), findsOneWidget);
    });

    testWidgets('kitchens only: as in #129, no occasions tile', (t) async {
      await t.pumpScreen(const ServicesTab(), flags: {Feature.kitchens});
      await settle(t);
      expect(find.text('الأطباق الجاهزة'), findsOneWidget);
      expect(find.text(_tile), findsNothing);
    });

    testWidgets('tiles in order: occasions, cooked dishes, charity', (t) async {
      await t.pumpScreen(const ServicesTab(), flags: {Feature.occasions, Feature.kitchens, Feature.charity});
      await settle(t);
      final occ = t.getTopLeft(find.text(_tile)).dy;
      final dishes = t.getTopLeft(find.text('الأطباق الجاهزة')).dy;
      final charity = t.getTopLeft(find.text('سهم الخير')).dy;
      expect(occ < dishes && dishes < charity, isTrue);
    });
  });

  group('home', () {
    Future<void> pump(WidgetTester t, Set<Feature> flags) async {
      await t.pumpScreen(
        const MainShell(location: Routes.home, child: HomeScreen()),
        overrides: catalogOverrides(FakeCatalog()),
        flags: flags,
      );
      await settle(t);
    }

    testWidgets('no card while the flag is off', (t) async {
      await pump(t, const {});
      expect(find.byType(OccasionsServiceCard), findsNothing);
    });

    testWidgets('the card opens the wizard with the flag on', (t) async {
      await pump(t, {Feature.occasions});
      await t.tap(find.text(_tile));
      await settle(t);
      expect(find.text('route:${Routes.occasionNew}'), findsOneWidget);
    });
  });

  group('account menu', () {
    const profile = CustomerProfile(
      phone: '+966512345678',
      fullName: 'عبدالرحمن',
      email: null,
      preferredLanguage: 'ar',
      marketingConsent: false,
    );
    List<dynamic> overrides() => [
      sessionProvider.overrideWith(_SignedIn.new),
      profileProvider.overrideWith((_) async => profile),
    ];

    testWidgets('no «مناسباتي» while the flag is off', (t) async {
      await t.pumpScreen(const AccountScreen(), overrides: overrides());
      await t.pumpAndSettle();
      expect(find.text(_mine), findsNothing);
    });

    testWidgets('«مناسباتي» opens the list with the flag on', (t) async {
      await t.pumpScreen(const AccountScreen(), overrides: overrides(), flags: {Feature.occasions});
      await t.pumpAndSettle();
      await t.ensureVisible(find.text(_mine));
      await t.tap(find.text(_mine));
      await t.pumpAndSettle();
      expect(find.text('route:${Routes.occasions}'), findsOneWidget);
    });
  });

  group('a CMS link of kind occasions', () {
    Future<void> pump(WidgetTester t, Set<Feature> flags) async {
      await t.pumpScreen(
        Consumer(
          builder: (context, ref, _) {
            // Banners and pop-ups sit behind `content`, so the flags have loaded by the time one is tapped.
            ref.watch(featureFlagsProvider);
            return TextButton(
              onPressed: () => openCmsLink(context, ref, (kind: CmsLinkKind.occasions, id: null, url: null)),
              child: const Text('banner'),
            );
          },
        ),
        flags: flags,
      );
      await settle(t);
      await t.tap(find.text('banner'));
      await settle(t);
    }

    testWidgets('opens the wizard with the flag on', (t) async {
      await pump(t, {Feature.occasions});
      expect(find.text('route:${Routes.occasionNew}'), findsOneWidget);
    });

    testWidgets('does nothing with the flag off', (t) async {
      await pump(t, const {});
      expect(find.text('banner'), findsOneWidget);
      expect(find.textContaining('route:'), findsNothing);
    });
  });

  group('the gate on the occasion routes', () {
    testWidgets('flag off: the unavailable state, not the screen', (t) async {
      await t.pumpScreen(const OccasionsGate(child: Text('wizard')));
      await settle(t);
      expect(find.text(_unavailable), findsOneWidget);
      expect(find.text('wizard'), findsNothing);
    });

    testWidgets('flag on: the screen', (t) async {
      await t.pumpScreen(const OccasionsGate(child: Text('wizard')), flags: {Feature.occasions});
      await settle(t);
      expect(find.text('wizard'), findsOneWidget);
      expect(find.text(_unavailable), findsNothing);
    });
  });

  test('a notification with the route occasion opens that request', () {
    expect(notificationLocation('occasion', 'r-1'), '/occasions/r-1');
    expect(notificationLocation('occasion', null), isNull);
    expect(notificationLocation('occasion', '..'), isNull);
  });
}
