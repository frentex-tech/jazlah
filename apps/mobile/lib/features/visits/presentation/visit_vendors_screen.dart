import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/visits/presentation/visits_providers.dart';
import 'package:jazlah/features/visits/presentation/visits_widgets.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «زيارات المزارع»: the farms offering visits, each to its booking. No Figma frame: the booking screen's farm
/// card in a list (docs/frontend/not-built-yet.md).
class VisitVendorsScreen extends ConsumerWidget {
  const VisitVendorsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final vendors = ref.watch(visitVendorsProvider);
    final Widget body;
    if (vendors.value case final list?) {
      body = list.items.isEmpty
          ? Center(
              child: JEmptyState(
                kind: JEmptyStateKind.visits,
                title: l10n.visitsVendorsEmptyTitle,
                body: l10n.visitsVendorsEmptyBody,
              ),
            )
          : LoadMoreListener(
              onEnd: () => ref.read(visitVendorsProvider.notifier).loadMore(),
              child: ListView(
                padding: const EdgeInsets.all(JSpace.s16),
                children: [
                  for (final (i, v) in list.items.indexed) ...[
                    if (i > 0) const SizedBox(height: JSpace.s12),
                    VisitFarmCard(
                      vendor: v,
                      onTap: () => context.push(Routes.visitBook(v.id)),
                      trailing: Text(
                        v.visitFeeHalalas == 0
                            ? l10n.visitsFeeFree
                            : l10n.visitsFeeAmount(visitPrice(l10n, v.visitFeeHalalas)),
                        style: JText.labelM,
                      ),
                    ),
                  ],
                  PagedFooter(
                    list: list,
                    onRetry: () => ref.read(visitVendorsProvider.notifier).loadMore(retry: true),
                  ),
                ],
              ),
            );
    } else if (vendors.hasError) {
      body = Center(
        child: CatalogErrorPanel(
          error: vendors.error!,
          title: l10n.visitsVendorsError,
          body: l10n.visitsErrorBody,
          onRetry: () => ref.invalidate(visitVendorsProvider),
        ),
      );
    } else {
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: [
          for (var i = 0; i < 3; i++) ...[if (i > 0) const SizedBox(height: JSpace.s12), const JSkeletonRow()],
        ],
      );
    }
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            JAppHeader.page(title: l10n.visitsVendorsTitle, cartLabel: l10n.cart, onBack: () => popOrHome(context)),
            Expanded(child: body),
          ],
        ),
      ),
    );
  }
}
