import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/shell/main_shell.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/cms/domain/cms.dart';
import 'package:jazlah/features/cms/presentation/cms_link.dart';
import 'package:jazlah/features/notifications/presentation/push_routing.dart';
import 'package:jazlah/features/profile/domain/customer_profile.dart';
import 'package:jazlah/features/profile/presentation/account_screen.dart';
import 'package:jazlah/features/profile/presentation/profile_providers.dart';
import 'package:jazlah/features/visits/presentation/visits_gate.dart';

import '../../helpers/pump_screen.dart';

const _tile = 'زيارات المزارع';
const _mine = 'زياراتي';

class _SignedIn extends SessionController {
  @override
  SessionStatus build() => SessionStatus.signedIn;
}

void main() {
  Future<void> settle(WidgetTester t) async {
    await t.pump(const Duration(seconds: 1));
    await t.pump(const Duration(seconds: 1));
  }

  const profile = CustomerProfile(
    phone: '+966512345678',
    fullName: 'عبدالرحمن',
    email: null,
    preferredLanguage: 'ar',
    marketingConsent: false,
  );
  List<dynamic> signedIn() => [
    sessionProvider.overrideWith(_SignedIn.new),
    profileProvider.overrideWith((_) async => profile),
  ];

  Future<void> deepLink(WidgetTester t, Set<Feature> flags) async {
    await t.pumpScreen(
      Builder(
        builder: (context) => TextButton(onPressed: () => context.go(Routes.visits), child: const Text('link')),
      ),
      flags: flags,
      routes: [
        GoRoute(path: Routes.home, builder: (_, _) => const Text('home')),
        GoRoute(
          path: Routes.visits,
          builder: (_, _) => const VisitsGate(child: Text('visits')),
        ),
      ],
    );
    await t.tap(find.text('link'));
    await t.pumpAndSettle();
  }

  group('flag off', () {
    testWidgets('no Services tile', (t) async {
      await t.pumpScreen(const ServicesTab());
      await settle(t);
      expect(find.text(_tile), findsNothing);
    });

    testWidgets('no «زياراتي» or «مواشيّ» in the account menu', (t) async {
      await t.pumpScreen(const AccountScreen(), overrides: signedIn());
      await t.pumpAndSettle();
      expect(find.text(_mine), findsNothing);
      expect(find.text('مواشيّ'), findsNothing);
    });

    testWidgets('a deep link to /services/visits goes home', (t) async {
      await deepLink(t, const {});
      await settle(t);
      expect(find.text('visits'), findsNothing);
      expect(find.text('home'), findsOneWidget);
    });
  });

  group('flag on', () {
    const on = {Feature.visits};

    testWidgets('visits alone shows the Services tab', (t) async {
      await t.pumpScreen(
        const MainShell(location: Routes.home, child: SizedBox()),
        flags: on,
      );
      await settle(t);
      expect(find.text('الخدمات'), findsOneWidget);
    });

    testWidgets('the Services tile opens the farms', (t) async {
      await t.pumpScreen(const ServicesTab(), flags: on);
      await settle(t);
      await t.tap(find.text(_tile));
      await settle(t);
      expect(find.text('route:${Routes.visits}'), findsOneWidget);
    });

    testWidgets('the account row opens «زياراتي»', (t) async {
      await t.pumpScreen(const AccountScreen(), overrides: signedIn(), flags: on);
      await t.pumpAndSettle();
      await t.ensureVisible(find.text(_mine));
      await t.tap(find.text(_mine));
      await t.pumpAndSettle();
      expect(find.text('route:${Routes.myVisits}'), findsOneWidget);
    });

    testWidgets('the account row opens «مواشيّ»', (t) async {
      await t.pumpScreen(const AccountScreen(), overrides: signedIn(), flags: on);
      await t.pumpAndSettle();
      await t.ensureVisible(find.text('مواشيّ'));
      await t.tap(find.text('مواشيّ'));
      await t.pumpAndSettle();
      expect(find.text('route:${Routes.animals}'), findsOneWidget);
    });

    testWidgets('a deep link to /services/visits opens it', (t) async {
      await deepLink(t, on);
      await settle(t);
      expect(find.text('visits'), findsOneWidget);
    });
  });

  group('a CMS link of kind visits', () {
    Future<void> pump(WidgetTester t, Set<Feature> flags) async {
      await t.pumpScreen(
        Consumer(
          builder: (context, ref, _) {
            ref.watch(featureFlagsProvider);
            return TextButton(
              onPressed: () => openCmsLink(context, ref, (kind: CmsLinkKind.visits, id: null, url: null)),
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

    testWidgets('opens the farms with the flag on', (t) async {
      await pump(t, {Feature.visits});
      expect(find.text('route:${Routes.visits}'), findsOneWidget);
    });

    testWidgets('does nothing with the flag off', (t) async {
      await pump(t, const {});
      expect(find.text('banner'), findsOneWidget);
      expect(find.textContaining('route:'), findsNothing);
    });
  });

  test('a visit notice opens the booking', () {
    expect(notificationLocation('visit', 'abc'), '/visits/abc');
    expect(notificationLocation('visit', ''), isNull);
  });
}
