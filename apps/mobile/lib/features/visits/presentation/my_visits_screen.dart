import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/visits/domain/visit.dart';
import 'package:jazlah/features/visits/presentation/visits_providers.dart';
import 'package:jazlah/features/visits/presentation/visits_widgets.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «زياراتي» (`GET /customer/visits?when=`): upcoming soonest first, past newest first; a booking opens its
/// detail. No Figma frame: the house list with tabs (docs/frontend/not-built-yet.md).
class MyVisitsScreen extends ConsumerStatefulWidget {
  const MyVisitsScreen({super.key});

  @override
  ConsumerState<MyVisitsScreen> createState() => _MyVisitsScreenState();
}

class _MyVisitsScreenState extends ConsumerState<MyVisitsScreen> {
  var _tab = 0;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final when = VisitsWhen.values[_tab];
    final provider = myVisitsProvider(when);
    final visits = ref.watch(provider);
    final Widget list;
    if (visits.value case final page?) {
      list = page.items.isEmpty
          ? Padding(
              padding: const EdgeInsets.only(top: JSpace.s32),
              child: when == VisitsWhen.upcoming
                  ? JEmptyState(
                      kind: JEmptyStateKind.visits,
                      title: l10n.visitsUpcomingEmptyTitle,
                      body: l10n.visitsUpcomingEmptyBody,
                      actionLabel: l10n.visitsBookVisit,
                      onAction: () => context.push(Routes.visits),
                    )
                  : JEmptyState(
                      kind: JEmptyStateKind.visits,
                      title: l10n.visitsPastEmptyTitle,
                      body: l10n.visitsPastEmptyBody,
                    ),
            )
          : Column(
              spacing: JSpace.s12,
              children: [
                for (final b in page.items) _VisitCard(booking: b),
                PagedFooter(list: page, onRetry: () => ref.read(provider.notifier).loadMore(retry: true)),
              ],
            );
    } else if (visits.hasError) {
      list = CatalogErrorPanel(
        error: visits.error!,
        title: l10n.visitsMineError,
        body: l10n.visitsErrorBody,
        onRetry: () => ref.invalidate(provider),
      );
    } else {
      list = Column(spacing: JSpace.s12, children: [for (var i = 0; i < 3; i++) const JSkeletonRow()]);
    }
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            JAppHeader.page(title: l10n.visitsMineTitle, cartLabel: l10n.cart, onBack: () => popOrHome(context)),
            Expanded(
              child: RefreshIndicator(
                color: JColors.ember,
                onRefresh: () => ref.refresh(provider.future),
                child: LoadMoreListener(
                  onEnd: () => ref.read(provider.notifier).loadMore(),
                  child: SingleChildScrollView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    padding: const EdgeInsets.all(JSpace.s16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      spacing: JSpace.s16,
                      children: [
                        JTabs(
                          labels: [l10n.visitsUpcoming, l10n.visitsPast],
                          selected: _tab,
                          onSelected: (i) => setState(() => _tab = i),
                        ),
                        list,
                      ],
                    ),
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// A booking in the list: the farm, the day and time, the visitors and the status.
class _VisitCard extends StatelessWidget {
  const _VisitCard({required this.booking});

  final VisitBooking booking;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final b = booking;
    return JCard(
      onTap: () => context.push(Routes.visit(b.id)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: JSpace.s8,
        children: [
          Row(
            children: [
              Expanded(child: Text(b.vendorName.of(context.lang), style: JText.labelM)),
              VisitStatusPill(b.status),
            ],
          ),
          Text(
            '${visitDayText(context, b.date)} · ${visitClock(l10n, b.start)}',
            style: JText.bodyM.copyWith(color: JColors.ink2),
          ),
          Text(
            '${l10n.visitsNumber(b.number)} · ${l10n.visitsVisitorCount(b.visitors)}',
            style: JText.bodyM.copyWith(color: JColors.ink2),
          ),
        ],
      ),
    );
  }
}
