import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/adha/presentation/adha_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// The Adha routes' guard (a deep link, or the flag or season turned off while open): [child] while there is a
/// season to show, a spinner while it loads, else the cooked dishes' "service unavailable" state. A failed read
/// passes to [child], which shows the error with a retry.
class AdhaGate extends ConsumerWidget {
  const AdhaGate({required this.child, super.key});

  final Widget child;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final season = ref.watch(adhaSeasonProvider);
    if (ref.watch(adhaVisibleProvider) || season.hasError) return child;
    if (season.isLoading) {
      return const Scaffold(
        body: Center(child: CircularProgressIndicator(color: JColors.ember)),
      );
    }
    final l10n = AppLocalizations.of(context);
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            JAppHeader.page(title: l10n.adhaTitle, cartLabel: l10n.cart, onBack: () => popOrHome(context)),
            Expanded(
              child: Center(
                child: JEmptyState(
                  kind: JEmptyStateKind.denied,
                  title: l10n.featureUnavailable,
                  body: l10n.featureUnavailableBody,
                  actionLabel: l10n.back,
                  onAction: () => popOrHome(context),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
