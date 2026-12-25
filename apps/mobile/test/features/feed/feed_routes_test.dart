import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/shell/main_shell.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/feed/presentation/feed_gate.dart';
import 'package:jazlah/features/profile/domain/customer_profile.dart';
import 'package:jazlah/features/profile/presentation/account_screen.dart';
import 'package:jazlah/features/profile/presentation/profile_providers.dart';

import '../../helpers/pump_screen.dart';

const _row = 'سوق الأعلاف';
const _mine = 'إعلاناتي في سوق الأعلاف';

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
        builder: (context) => TextButton(onPressed: () => context.go(Routes.feed), child: const Text('link')),
      ),
      flags: flags,
      routes: [
        GoRoute(path: Routes.home, builder: (_, _) => const Text('home')),
        GoRoute(
          path: Routes.feed,
          builder: (_, _) => const FeedGate(child: Text('feed')),
        ),
      ],
    );
    await t.tap(find.text('link'));
    await t.pumpAndSettle();
  }

  group('flag off', () {
    testWidgets('no Services tab and no row', (t) async {
      await t.pumpScreen(const MainShell(location: Routes.home, child: SizedBox()));
      await settle(t);
      expect(find.text('الخدمات'), findsNothing);

      await t.pumpScreen(const ServicesTab());
      await settle(t);
      expect(find.text(_row), findsNothing);
    });

    testWidgets('no «إعلاناتي» in the account menu', (t) async {
      await t.pumpScreen(const AccountScreen(), overrides: signedIn());
      await t.pumpAndSettle();
      expect(find.text(_mine), findsNothing);
    });

    testWidgets('a deep link to /services/feed goes home', (t) async {
      await deepLink(t, const {});
      await settle(t);
      expect(find.text('feed'), findsNothing);
      expect(find.text('home'), findsOneWidget);
    });
  });

  group('flag on', () {
    const on = {Feature.feed};

    testWidgets('feed alone shows the Services tab', (t) async {
      await t.pumpScreen(
        const MainShell(location: Routes.home, child: SizedBox()),
        flags: on,
      );
      await settle(t);
      expect(find.text('الخدمات'), findsOneWidget);
    });

    testWidgets('the Services row opens the feed', (t) async {
      await t.pumpScreen(const ServicesTab(), flags: on);
      await settle(t);
      await t.tap(find.text(_row));
      await settle(t);
      expect(find.text('route:${Routes.feed}'), findsOneWidget);
    });

    testWidgets('the account row opens «إعلاناتي»', (t) async {
      await t.pumpScreen(const AccountScreen(), overrides: signedIn(), flags: on);
      await t.pumpAndSettle();
      await t.ensureVisible(find.text(_mine));
      await t.tap(find.text(_mine));
      await t.pumpAndSettle();
      expect(find.text('route:${Routes.myFeedListings}'), findsOneWidget);
    });

    testWidgets('a deep link to /services/feed opens it', (t) async {
      await deepLink(t, on);
      await settle(t);
      expect(find.text('feed'), findsOneWidget);
    });
  });
}
