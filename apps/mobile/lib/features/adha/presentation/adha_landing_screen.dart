import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/adha/domain/adha.dart';
import 'package:jazlah/features/adha/presentation/adha_providers.dart';
import 'package:jazlah/features/adha/presentation/adha_selection.dart';
import 'package:jazlah/features/adha/presentation/adha_widgets.dart';
import 'package:jazlah/features/cart/presentation/cart_providers.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «الأضاحي» (Figma 62-OCC-DES-1 "3. Adha landing"), behind `adha`: the season hero, its phase and the offers.
/// Every date comes from the API (never computed), shown as a Riyadh day.
class AdhaLandingScreen extends ConsumerWidget {
  const AdhaLandingScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final season = ref.watch(adhaSeasonProvider);
    final open = season.value?.isOpen ?? false;
    final offers = ref.watch(adhaProductsProvider).value ?? const <ProductCard>[];
    final first = offers.firstOrNull;
    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            JAppHeader.page(
              title: l10n.adhaTitle,
              cartLabel: l10n.cart,
              onCart: () => openCart(context),
              cartCount: ref.watch(cartCountProvider),
              onBack: () => popOrHome(context),
            ),
            Expanded(
              child: season.when(
                loading: () => ListView(
                  padding: const EdgeInsets.all(JSpace.s16),
                  children: [
                    Container(
                      height: 190,
                      decoration: BoxDecoration(color: JColors.sand, borderRadius: BorderRadius.circular(JRadius.md)),
                    ),
                    for (var i = 0; i < 3; i++) ...[const SizedBox(height: JSpace.s12), const JSkeletonRow()],
                  ],
                ),
                error: (e, _) => ListView(
                  padding: const EdgeInsets.all(JSpace.s16),
                  children: [
                    CatalogErrorPanel(
                      error: e,
                      title: l10n.adhaError,
                      body: l10n.adhaErrorBody,
                      onRetry: () => ref.invalidate(adhaSeasonProvider),
                    ),
                  ],
                ),
                // No season (inactive, or `adha` off): the service-unavailable state, as «الأطباق الجاهزة».
                data: (s) => s == null
                    ? Center(
                        child: JEmptyState(
                          kind: JEmptyStateKind.denied,
                          title: l10n.featureUnavailable,
                          body: l10n.featureUnavailableBody,
                          actionLabel: l10n.back,
                          onAction: () => popOrHome(context),
                        ),
                      )
                    : RefreshIndicator(
                        color: JColors.ember,
                        onRefresh: () => quietly(
                          Future.wait([
                            ref.refresh(adhaSeasonProvider.future),
                            ref.refresh(adhaProductsProvider.future),
                          ]),
                        ),
                        child: _Body(season: s),
                      ),
              ),
            ),
            if (season.value != null)
              Padding(
                padding: const EdgeInsets.fromLTRB(JSpace.s16, JSpace.s8, JSpace.s16, JSpace.s16),
                child: JButton(
                  label: l10n.adhaBook,
                  expand: true,
                  // The first offer's page holds the day picker (Figma has one CTA for the season).
                  onPressed: open && first != null ? () => context.push(Routes.product(first.id)) : null,
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _Body extends ConsumerWidget {
  const _Body({required this.season});

  final AdhaSeason season;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final offers = ref.watch(adhaProductsProvider);
    final s = season;
    final note = switch (s.phaseText(ref.watch(adhaClockProvider)())) {
      AdhaPhaseText.openEarly => AdhaNote(
        kind: AdhaNoteKind.success,
        title: l10n.adhaEarlyOpen,
        body: s.earlyBookingEndsAt == null
            ? null
            : l10n.adhaEarlyUntil(adhaInstantText(context, s.earlyBookingEndsAt!)),
      ),
      AdhaPhaseText.openDirect => AdhaNote(kind: AdhaNoteKind.success, title: l10n.adhaPhaseDirect),
      AdhaPhaseText.opensAt => AdhaNote(
        kind: AdhaNoteKind.warning,
        title: l10n.adhaPhaseOpensAt(adhaInstantText(context, s.bookingOpensAt)),
      ),
      AdhaPhaseText.ended => AdhaNote(kind: AdhaNoteKind.warning, title: l10n.adhaPhaseEnded),
      AdhaPhaseText.closed => AdhaNote(kind: AdhaNoteKind.warning, title: l10n.adhaPhaseClosed),
    };
    return ListView(
      physics: const AlwaysScrollableScrollPhysics(),
      padding: const EdgeInsets.all(JSpace.s16),
      children: [
        _Hero(
          image: offers.value?.firstOrNull?.coverUrl,
          title: l10n.adhaHeroTitle(s.hijriYear),
          subtitle: l10n.adhaHeroExpected(adhaDateText(context, s.eidDate)),
        ),
        const SizedBox(height: JSpace.s12),
        note,
        ...offers.when(
          loading: () => [
            for (var i = 0; i < 3; i++) ...[const SizedBox(height: JSpace.s12), const JSkeletonRow()],
          ],
          error: (e, _) => [
            const SizedBox(height: JSpace.s12),
            CatalogErrorPanel(
              error: e,
              title: l10n.adhaError,
              body: l10n.adhaErrorBody,
              onRetry: () => ref.invalidate(adhaProductsProvider),
            ),
          ],
          data: (list) => [
            for (final p in list) ...[
              const SizedBox(height: JSpace.s12),
              _Offer(product: p, onTap: s.isOpen ? () => context.push(Routes.product(p.id)) : null),
            ],
          ],
        ),
      ],
    );
  }
}

class _Hero extends StatelessWidget {
  const _Hero({required this.image, required this.title, required this.subtitle});

  final String? image;
  final String title;
  final String subtitle;

  @override
  Widget build(BuildContext context) => ClipRRect(
    borderRadius: BorderRadius.circular(JRadius.md),
    child: SizedBox(
      height: 190,
      child: Stack(
        fit: StackFit.expand,
        children: [
          CatalogImage(image),
          DecoratedBox(
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
                colors: [JColors.scrim.withValues(alpha: 0), JColors.scrim.withValues(alpha: 0.8)],
              ),
            ),
          ),
          Padding(
            padding: const EdgeInsets.all(JSpace.s16),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.end,
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(title, style: JText.h1.copyWith(color: JColors.paper)),
                const SizedBox(height: JSpace.s4),
                Text(subtitle, style: JText.bodyM.copyWith(color: JColors.paper)),
              ],
            ),
          ),
        ],
      ),
    ),
  );
}

class _Offer extends StatelessWidget {
  const _Offer({required this.product, required this.onTap});

  final ProductCard product;

  /// Null while booking is closed.
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final p = product;
    final line = [
      if (p.minPriceHalalas != null) l10n.adhaFromPrice(l10n.productPrice(formatHalalas(p.minPriceHalalas!))),
      ?p.subtitle?.of(context.lang),
    ].join(' · ');
    return Semantics(
      button: true,
      enabled: onTap != null,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.all(JSpace.s16),
          decoration: BoxDecoration(
            color: JColors.paper,
            borderRadius: BorderRadius.circular(JRadius.md),
            border: Border.all(color: JColors.line),
          ),
          child: Row(
            children: [
              ClipRRect(
                borderRadius: BorderRadius.circular(JRadius.md),
                child: SizedBox.square(dimension: 64, child: CatalogImage(p.coverUrl)),
              ),
              const SizedBox(width: JSpace.s12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(p.name.of(context.lang), style: JText.labelM),
                    const SizedBox(height: JSpace.s4),
                    Text(line, style: JText.bodyM.copyWith(color: JColors.ink2)),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
