import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/feed/presentation/feed_providers.dart';
import 'package:jazlah/features/feed/presentation/requests/buy_request_card.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «طلبات الشراء» (FED-MOB-1 #152, Figma 131-50100; loading 131-50137, empty 131-50158, error 131-50179): type
/// chips, the open requests newest first with load more, and «انشر طلب شراء» pinned under the list.
class BuyRequestsScreen extends ConsumerWidget {
  const BuyRequestsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final board = ref.watch(feedBuyRequestsProvider);
    final typeId = ref.watch(feedBoardTypeProvider);
    // The form route is signed-in only: a guest goes to sign-in and comes back to it.
    void post() => unawaited(context.push(Routes.feedRequestNew));
    final banned = feedBannedOf(ref);

    final types = ref.watch(feedTypesProvider).value ?? const [];
    final chips = Wrap(
      spacing: JSpace.s8,
      runSpacing: JSpace.s8,
      // Figma packs the chips to the left in Arabic too (house convention: as drawn).
      alignment: WrapAlignment.end,
      children: [
        JChip(
          label: l10n.seeAll,
          selected: typeId == null,
          onTap: () => ref.read(feedBoardTypeProvider.notifier).typeId = null,
        ),
        for (final t in types)
          JChip(
            label: t.name.of(l10n.localeName),
            selected: typeId == t.id,
            onTap: () => ref.read(feedBoardTypeProvider.notifier).typeId = t.id,
          ),
      ],
    );

    final Widget body;
    final list = board.value;
    if (list == null && board.hasError) {
      body = Center(
        child: SingleChildScrollView(
          child: CatalogErrorPanel(
            error: board.error!,
            title: l10n.feedRequestsErrorTitle,
            body: l10n.feedRequestsErrorBody,
            onRetry: () => ref.invalidate(feedBuyRequestsProvider),
          ),
        ),
      );
    } else if (list == null) {
      body = ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: [
          Container(
            height: 44,
            decoration: BoxDecoration(color: JColors.sand, borderRadius: BorderRadius.circular(JRadius.pill)),
          ),
          for (var i = 0; i < 3; i++) ...[
            const SizedBox(height: JSpace.s16),
            Container(
              padding: const EdgeInsets.all(JSpace.s12),
              decoration: BoxDecoration(
                color: JColors.paper,
                borderRadius: BorderRadius.circular(JRadius.md),
                border: Border.all(color: JColors.line),
              ),
              child: const JSkeletonRow(thumb: 96, bars: [180, 140, 100], crossAxisAlignment: CrossAxisAlignment.start),
            ),
          ],
        ],
      );
    } else if (list.items.isEmpty && typeId == null) {
      body = Center(
        child: SingleChildScrollView(
          child: JEmptyState(
            kind: JEmptyStateKind.buyRequests,
            title: l10n.feedRequestsEmptyTitle,
            body: l10n.feedRequestsEmptyBody,
            actionLabel: banned ? null : l10n.feedPostBuyRequest,
            onAction: banned ? null : post,
          ),
        ),
      );
    } else {
      body = RefreshIndicator(
        color: JColors.ember,
        onRefresh: () => quietly(ref.refresh(feedBuyRequestsProvider.future)),
        child: LoadMoreListener(
          onEnd: () => unawaited(ref.read(feedBuyRequestsProvider.notifier).loadMore()),
          child: ListView(
            physics: const AlwaysScrollableScrollPhysics(),
            padding: const EdgeInsets.fromLTRB(JSpace.s16, JSpace.s16, JSpace.s16, 0),
            children: [
              chips,
              if (list.items.isEmpty)
                JEmptyState(
                  kind: JEmptyStateKind.buyRequests,
                  title: l10n.feedRequestsEmptyTitle,
                  body: l10n.feedRequestsEmptyBody,
                ),
              for (final r in list.items) ...[
                const SizedBox(height: JSpace.s16),
                FeedBuyRequestCard(
                  request: r,
                  onRespond: banned ? null : () => unawaited(respondToBuyRequest(context, ref, r)),
                ),
              ],
              PagedFooter(
                list: list,
                onRetry: () => unawaited(ref.read(feedBuyRequestsProvider.notifier).loadMore(retry: true)),
              ),
            ],
          ),
        ),
      );
    }

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            JAppHeader.page(title: l10n.feedRequestsTitle, cartLabel: l10n.cart, onBack: () => popOrHome(context)),
            Expanded(child: body),
            if (!banned && list != null && (list.items.isNotEmpty || typeId != null))
              Padding(
                padding: const EdgeInsets.all(JSpace.s16),
                child: JButton(label: l10n.feedPostRequestCta, expand: true, onPressed: post),
              ),
          ],
        ),
      ),
    );
  }
}
