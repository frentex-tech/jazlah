import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:jazlah/app/locale.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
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
    _life = AppLifecycleListener(onResume: () => ref.read(settingsRefreshProvider.notifier).fire());
  }

  @override
  void dispose() {
    _life.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    ref.watch(pushRoutingProvider);
    return MaterialApp.router(
      onGenerateTitle: (context) => AppLocalizations.of(context).appName,
      debugShowCheckedModeBanner: false,
      theme: buildJazlahTheme(),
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
