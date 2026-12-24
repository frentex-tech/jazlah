import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/cart/presentation/cart_screen.dart' show CartCard;
import 'package:jazlah/l10n/app_localizations.dart';

/// The occasion routes behind the `occasions` flag: off (a deep link, a stale push, the flag flipped while open)
/// shows the cooked dishes' "service unavailable" state instead of [child], so nothing of the feature is fetched.
class OccasionsGate extends ConsumerWidget {
  const OccasionsGate({required this.child, super.key});

  final Widget child;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    if (ref.watch(featureOnProvider(Feature.occasions))) return child;
    final l10n = AppLocalizations.of(context);
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            JAppHeader.page(title: l10n.occServicesTileTitle, cartLabel: l10n.cart, onBack: () => popOrHome(context)),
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

/// «ذبائح المناسبات», the Services tab row (like «الأطباق الجاهزة») and the home entry; opens the request wizard.
/// Callers show it only while `occasions` is on.
class OccasionsServiceCard extends StatelessWidget {
  const OccasionsServiceCard({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Semantics(
      button: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () => context.push(Routes.occasionNew),
        child: CartCard(
          gap: 0,
          padding: JSpace.s16,
          children: [
            Row(
              children: [
                Container(
                  width: 44,
                  height: 44,
                  decoration: const BoxDecoration(color: JColors.sand, shape: BoxShape.circle),
                  child: const Icon(JIcons.usersThree, size: 22, color: JColors.brand),
                ),
                const SizedBox(width: JSpace.s12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(l10n.occServicesTileTitle, style: JText.h3),
                      Text(l10n.occServicesTileSubtitle, style: JText.bodyM.copyWith(color: JColors.ink2)),
                    ],
                  ),
                ),
                Icon(
                  Directionality.of(context) == TextDirection.rtl ? JIcons.caretLeft : JIcons.caretRight,
                  size: 16,
                  color: JColors.muted,
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

/// «مناسباتي» under the Services tile: the customer's requests.
class MyOccasionsLink extends StatelessWidget {
  const MyOccasionsLink({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Semantics(
      button: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () => context.push(Routes.occasions),
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: JSpace.s4, vertical: JSpace.s8),
          child: Row(
            children: [
              const Icon(JIcons.calendarBlank, size: 18, color: JColors.brand),
              const SizedBox(width: JSpace.s8),
              Expanded(
                child: Text(l10n.occMine, style: JText.bodyM.copyWith(color: JColors.brand)),
              ),
              Icon(
                Directionality.of(context) == TextDirection.rtl ? JIcons.caretLeft : JIcons.caretRight,
                size: 14,
                color: JColors.muted,
              ),
            ],
          ),
        ),
      ),
    );
  }
}
