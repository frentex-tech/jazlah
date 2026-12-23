import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/cart/presentation/cart_screen.dart' show CartCard;
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/occasions/domain/occasion.dart';
import 'package:jazlah/features/occasions/presentation/occasion_detail_widgets.dart';
import 'package:jazlah/features/occasions/presentation/occasions_providers.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// OCC-MOB-1 (#124): «مناسباتي», the customer's requests, newest first.
class OccasionsListScreen extends ConsumerWidget {
  const OccasionsListScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final page = ref.watch(occasionsListProvider);
    final list = page.value;
    final body = switch (page) {
      AsyncValue(:final error?) when !page.hasValue => Center(
        child: CatalogErrorPanel(
          error: error,
          title: l10n.occListError,
          body: l10n.occCheckConnection,
          onRetry: () => ref.invalidate(occasionsListProvider),
        ),
      ),
      AsyncValue(hasValue: false) => ListView(
        padding: const EdgeInsets.all(JSpace.s16),
        children: [
          for (var i = 0; i < 3; i++) ...[const JSkeletonRow(), const SizedBox(height: JSpace.s12)],
        ],
      ),
      AsyncValue(value: final p?) when p.items.isEmpty => Center(
        child: SingleChildScrollView(
          child: JEmptyState(
            kind: JEmptyStateKind.orders,
            title: l10n.occListEmptyTitle,
            body: l10n.occListEmptyBody,
            actionLabel: l10n.occNewRequest,
            onAction: () => unawaited(context.push(Routes.occasionNew)),
          ),
        ),
      ),
      _ => LoadMoreListener(
        onEnd: () => ref.read(occasionsListProvider.notifier).loadMore(),
        child: RefreshIndicator(
          color: JColors.ember,
          onRefresh: () => quietly(ref.refresh(occasionsListProvider.future)),
          child: ListView.separated(
            padding: const EdgeInsets.all(JSpace.s16),
            physics: const AlwaysScrollableScrollPhysics(),
            itemCount: list!.items.length + 1,
            separatorBuilder: (_, _) => const SizedBox(height: JSpace.s12),
            itemBuilder: (_, i) => i < list.items.length
                ? _OccasionCard(item: list.items[i])
                : PagedFooter(
                    list: list,
                    onRetry: () => ref.read(occasionsListProvider.notifier).loadMore(retry: true),
                  ),
          ),
        ),
      ),
    };
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            JAppHeader.page(title: l10n.occMine, cartLabel: l10n.cart, onBack: () => popOrHome(context)),
            Expanded(child: body),
          ],
        ),
      ),
    );
  }
}

/// The hint for the request's next step; none for cancel (always offered, never the step to take).
String? _hint(AppLocalizations l10n, OccasionAction? a) => switch (a) {
  OccasionAction.accept => l10n.occAccept,
  OccasionAction.requestChange => l10n.occRequestNewQuote,
  OccasionAction.payDeposit => l10n.occPayDepositShort,
  OccasionAction.payFull => l10n.occFullPart,
  OccasionAction.payBalance => l10n.occPayBalanceShort,
  OccasionAction.chooseCodBalance => l10n.occCodBalance,
  OccasionAction.cancel || null => null,
};

class _OccasionCard extends StatelessWidget {
  const _OccasionCard({required this.item});

  final OccasionSummary item;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final lang = context.lang;
    final hint = item.status == OccasionStatus.needsQuote ? l10n.occAwaitingQuoteTitle : _hint(l10n, item.nextAction);
    return Semantics(
      button: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () => unawaited(context.push(Routes.occasion(item.id))),
        child: CartCard(
          gap: JSpace.s8,
          padding: JSpace.s16,
          children: [
            Row(
              children: [
                Expanded(child: Text(l10n.occNumber(item.number), style: JText.h3)),
                occasionStatusBadge(l10n, item.status),
              ],
            ),
            Text('${item.type.name.of(lang)} · ${item.summary.of(lang)}', style: JText.labelM),
            Text(occasionDayText(context, item.eventDate), style: JText.bodyM.copyWith(color: JColors.ink2)),
            Row(
              children: [
                Expanded(child: Text(l10n.productPrice(formatHalalas(item.totalHalalas)), style: JText.labelM)),
                if (hint != null)
                  Flexible(
                    child: Text(hint, style: JText.bodyM.copyWith(color: JColors.ember)),
                  ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
