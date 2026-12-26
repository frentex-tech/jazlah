import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/feed/presentation/feed_providers.dart';
import 'package:jazlah/features/feed/presentation/requests/my_buy_request_card.dart';
import 'package:jazlah/features/feed/presentation/seller/post_listing_screen.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «طلباتي» (pattern of «إعلاناتي», no Figma frame), in the shell, signed in only (/account/*). Tabs مفتوحة / مغلقة
/// / منتهية / محذوفة من الإدارة without counts: the API has no request counts.
class MyBuyRequestsScreen extends ConsumerStatefulWidget {
  const MyBuyRequestsScreen({super.key});

  static const List<FeedBuyRequestStatus> tabs = [
    FeedBuyRequestStatus.open,
    FeedBuyRequestStatus.closed,
    FeedBuyRequestStatus.expired,
    FeedBuyRequestStatus.removed,
  ];

  @override
  ConsumerState<MyBuyRequestsScreen> createState() => _MyBuyRequestsScreenState();
}

class _MyBuyRequestsScreenState extends ConsumerState<MyBuyRequestsScreen> {
  var _tab = 0;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final status = MyBuyRequestsScreen.tabs[_tab];
    final provider = myFeedBuyRequestsProvider(status);
    final pages = ref.watch(provider);
    final list = pages.value;
    const skeleton = JSkeletonRow(thumb: 96, bars: [180, 140, 100], crossAxisAlignment: CrossAxisAlignment.start);
    final Widget items;
    if (pages.hasError && list == null) {
      items = CatalogErrorPanel(
        error: pages.error!,
        title: l10n.feedRequestsErrorTitle,
        body: l10n.feedRequestsErrorBody,
        onRetry: () => ref.invalidate(provider),
      );
    } else if (list == null) {
      items = const Column(spacing: JSpace.s16, children: [skeleton, skeleton, skeleton]);
    } else if (list.items.isEmpty) {
      items = Padding(
        padding: const EdgeInsets.symmetric(vertical: JSpace.s24),
        child: Column(
          spacing: JSpace.s16,
          children: [
            Text(
              l10n.feedRequestsTabEmpty,
              textAlign: TextAlign.center,
              style: JText.bodyM.copyWith(color: JColors.ink2),
            ),
            if (status == FeedBuyRequestStatus.open)
              JButton(label: l10n.feedPostRequestCta, onPressed: () => context.push(Routes.feedRequestNew)),
          ],
        ),
      );
    } else {
      items = Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: JSpace.s16,
        children: [
          for (final mine in list.items) MyBuyRequestCard(key: ValueKey(mine.request.id), mine: mine),
          if (list.loadingMore || list.moreError != null)
            PagedFooter(list: list, onRetry: () => ref.read(provider.notifier).loadMore(retry: true)),
        ],
      );
    }

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            feedPageHeader(context, l10n.feedMyRequestsTitle),
            Expanded(
              child: LoadMoreListener(
                onEnd: () => ref.read(provider.notifier).loadMore(),
                child: SingleChildScrollView(
                  padding: const EdgeInsets.all(JSpace.s16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    spacing: JSpace.s16,
                    children: [
                      JTabs(
                        labels: [
                          l10n.feedReqTabOpen,
                          l10n.feedReqTabClosed,
                          l10n.feedReqTabExpired,
                          l10n.feedReqTabRemoved,
                        ],
                        selected: _tab,
                        onSelected: (i) => setState(() => _tab = i),
                      ),
                      items,
                    ],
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
