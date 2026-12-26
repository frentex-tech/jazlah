import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:jazlah/app/locale.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/realtime/rt_socket.dart';
import 'package:jazlah/core/realtime/rt_socket_provider.dart';
import 'package:jazlah/features/chat/presentation/chat_providers.dart';
import 'package:jazlah/features/notifications/presentation/push_routing.dart';
import 'package:jazlah/l10n/app_localizations.dart';

class JazlahApp extends ConsumerStatefulWidget {
  const JazlahApp({super.key});

  @override
  ConsumerState<JazlahApp> createState() => _JazlahAppState();
}

class _JazlahAppState extends ConsumerState<JazlahApp> {
  late final AppLifecycleListener _life;

  @override
  void initState() {
    super.initState();
    // The admin may have turned a feature on or off while the app was away: read the flags again.
    _life = AppLifecycleListener(
      // No socket in the background, so the server sends the chat pushes (chat.md §10). Never opened just to close it.
      onPause: () {
        ref.read(appPausedProvider.notifier).set(paused: true);
        _openSocket?.pause();
      },
      onResume: () {
        ref.read(appPausedProvider.notifier).set(paused: false);
        ref.read(settingsRefreshProvider.notifier).fire();
        _openSocket?.resume();
      },
    );
  }

  /// The shared socket when something already uses it: pausing must not create one.
  // The replacement the deprecation names, `provider.exist`, is not in riverpod 3.5.
  // ignore: deprecated_member_use
  RtSocket? get _openSocket => ref.exists(rtSocketProvider) ? ref.read(rtSocketProvider) : null;

  @override
  void dispose() {
    _life.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    ref
      ..watch(pushRoutingProvider)
      ..watch(chatSyncProvider);
    return MaterialApp.router(
      onGenerateTitle: (context) => AppLocalizations.of(context).appName,
      debugShowCheckedModeBanner: false,
      theme: buildJazlahTheme(),
      // Dark status bar icons, which a dark screen overrides with its own region. Not SystemUiOverlayStyle.dark: that
      // one also turns Android's navigation bar black.
      builder: (_, child) => AnnotatedRegion<SystemUiOverlayStyle>(
        value: const SystemUiOverlayStyle(
          statusBarBrightness: Brightness.light,
          statusBarIconBrightness: Brightness.dark,
        ),
        child: child!,
      ),
      routerConfig: ref.watch(routerProvider),
      // null follows the device; Arabic is first, so it is the fallback for other languages.
      locale: ref.watch(localeProvider),
      supportedLocales: const [Locale('ar'), Locale('en')],
      localizationsDelegates: const [
        AppLocalizations.delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
    );
  }
}
