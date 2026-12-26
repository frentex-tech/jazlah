import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/shell/main_shell.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/storage/prefs.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/chat/presentation/chat_providers.dart';
import 'package:jazlah/features/feed/presentation/feed_gate.dart';
import 'package:jazlah/features/feed/presentation/seller/my_listings_screen.dart';
import 'package:jazlah/features/profile/domain/customer_profile.dart';
import 'package:jazlah/features/profile/presentation/account_screen.dart';
import 'package:jazlah/features/profile/presentation/profile_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../helpers/catalog_fakes.dart';
import '../../helpers/pump_screen.dart';

const _row = 'سوق الأعلاف';
const _mine = 'إعلاناتي في سوق الأعلاف';

class _SignedIn extends SessionController {
  @override
  SessionStatus build() => SessionStatus.signedIn;
}

class _Guest extends SessionController {
  @override
  SessionStatus build() => SessionStatus.guest;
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

    testWidgets('chat alone shows the Services tab; «المحادثات» opens the list with its unread count', (t) async {
      await t.pumpScreen(
        const MainShell(location: Routes.home, child: SizedBox()),
        flags: const {Feature.chat},
      );
      await settle(t);
      expect(find.text('الخدمات'), findsOneWidget);

      await t.pumpScreen(
        const ServicesTab(),
        flags: const {Feature.chat},
        overrides: [chatUnreadProvider.overrideWithValue(3)],
      );
      await settle(t);
      expect(find.text('رسائلك مع بائعي الأعلاف'), findsOneWidget);
      expect(find.text('3'), findsOneWidget);
      expect(find.text(_row), findsNothing); // the feed row needs `feed`
      await t.tap(find.text('المحادثات'));
      await settle(t);
      expect(find.text('route:${Routes.chats}'), findsOneWidget);
    });

    testWidgets('no «المحادثات» row with chat off', (t) async {
      await t.pumpScreen(const ServicesTab(), flags: on);
      await settle(t);
      expect(find.text('المحادثات'), findsNothing);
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

  group('the real router: the feed forms', () {
    const forms = [Routes.feedPost, Routes.feedRequestNew, Routes.feedSellerApply, '/feed/listings/l-1/edit'];

    /// Opens [path] on the app's router and answers where it landed.
    Future<String> land(
      WidgetTester t,
      String path, {
      required bool user,
      required Future<Set<Feature>> Function() flags,
    }) async {
      SharedPreferences.setMockInitialValues({'locale': 'ar', 'onboardingSeen': true});
      final c = ProviderContainer(
        overrides: [
          envProvider.overrideWithValue(const Env(Flavor.dev)),
          prefsProvider.overrideWithValue(await Prefs.load()),
          if (user) ...signedIn().cast() else sessionProvider.overrideWith(_Guest.new),
          featureFlagsProvider.overrideWith((_) => flags()),
          ...catalogOverrides(FakeCatalog()).cast(),
        ],
      );
      addTearDown(c.dispose);
      final router = c.read(routerProvider);
      await t.pumpWidget(
        UncontrolledProviderScope(
          container: c,
          child: MaterialApp.router(
            theme: buildJazlahTheme(),
            locale: const Locale('ar'),
            localizationsDelegates: AppLocalizations.localizationsDelegates,
            supportedLocales: AppLocalizations.supportedLocales,
            routerConfig: router,
          ),
        ),
      );
      await t.pump();
      router.go(path);
      await t.pump(const Duration(seconds: 1));
      await t.pump(const Duration(seconds: 1));
      return router.routerDelegate.currentConfiguration.uri.path;
    }

    for (final path in forms) {
      testWidgets('flag off: a guest link to $path goes home, not to sign-in', (t) async {
        expect(await land(t, path, user: false, flags: () async => const {}), Routes.home);
      });
    }

    testWidgets('flag on: a guest still goes to sign-in', (t) async {
      expect(await land(t, Routes.feedPost, user: false, flags: () async => const {Feature.feed}), Routes.phone);
    });

    // A listing notification (JAZ-MOB-2's Routes.myFeedListingOf) opens «إعلاناتي» on that listing.
    testWidgets('«إعلاناتي» passes ?listing= to the screen', (t) async {
      const path = '${Routes.myFeedListings}?listing=l-9';
      expect(await land(t, path, user: true, flags: () async => const {Feature.feed}), Routes.myFeedListings);
      expect(t.widget<MyListingsScreen>(find.byType(MyListingsScreen)).focusListingId, 'l-9');
    });

    testWidgets('flags still loading (cold start): a signed-in user stays, FeedGate waits', (t) async {
      final never = Completer<Set<Feature>>();
      expect(await land(t, Routes.feedPost, user: true, flags: () => never.future), Routes.feedPost);
      expect(find.byType(FeedGate), findsOneWidget);
    });
  });
}
