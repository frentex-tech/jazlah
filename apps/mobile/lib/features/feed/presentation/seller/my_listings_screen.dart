import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/feed/presentation/feed_providers.dart';
import 'package:jazlah/features/feed/presentation/seller/my_listing_card.dart';
import 'package:jazlah/features/feed/presentation/seller/post_listing_screen.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «إعلاناتي» (Figma 131-52225 live tab, 131-52304 loading, 131-52325 empty, 131-52346 error, 131-52367 not a seller),
/// in the shell. Tabs منشورة / متوقفة / منتهية / محذوفة من الإدارة with the `/feed/me` counts (D-1: no review tabs).
/// A banned seller with listings reads them only (P4M-2): a ban notice on top, no «إعلان جديد», take-down buttons only.
class MyListingsScreen extends ConsumerStatefulWidget {
  const MyListingsScreen({this.focusListingId, super.key});

  /// `?listing=<id>` from a listing notification: opens on that listing's tab (removed → its reason).
  final String? focusListingId;

  static const List<FeedListingStatus> tabs = [
    FeedListingStatus.active,
    FeedListingStatus.paused,
    FeedListingStatus.expired,
    FeedListingStatus.removed,
  ];

  @override
  ConsumerState<MyListingsScreen> createState() => _MyListingsScreenState();
}

class _MyListingsScreenState extends ConsumerState<MyListingsScreen> {
  var _tab = 0;

  /// The [MyListingsScreen.focusListingId] tab was picked (or the user picked one first).
  var _focused = false;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final signedIn = ref.watch(sessionProvider) == SessionStatus.signedIn;
    final me = ref.watch(feedMeProvider);
    final m = me.value;
    if (widget.focusListingId case final id? when !_focused && signedIn) {
      final focus = ref.watch(myFeedListingProvider(id));
      // A failed read stays on the first tab.
      if (!focus.isLoading || focus.hasValue) {
        _focused = true;
        final i = MyListingsScreen.tabs.indexOf(focus.value?.listing.status ?? FeedListingStatus.unknown);
        if (i >= 0) _tab = i;
      }
    }
    final readOnly = m != null && feedBannedMe(m) && feedHasListings(m);

    Widget panel(Widget child) => Center(child: SingleChildScrollView(child: child));
    final Widget body;
    if (!signedIn) {
      body = panel(
        JEmptyState(
          kind: JEmptyStateKind.denied,
          title: l10n.feedSignInTitle,
          body: l10n.feedSignInBody,
          actionLabel: l10n.signIn,
          onAction: () => context.push('${Routes.phone}?from=${Uri.encodeComponent(Routes.myFeedListings)}'),
        ),
      );
    } else if (me.hasError && m == null) {
      body = panel(
        CatalogErrorPanel(
          error: me.error!,
          title: l10n.feedMyErrorTitle,
          body: l10n.feedMyErrorBody,
          onRetry: () => ref.invalidate(feedMeProvider),
        ),
      );
    } else if (m == null) {
      body = const _Skeleton(tabs: true);
    } else if (!readOnly && (!m.isSeller || feedBannedMe(m))) {
      body = panel(feedSellerGate(context, m, deniedBody: l10n.feedNotSellerListingsBody));
    } else if (MyListingsScreen.tabs.every((s) => m.listingCounts.of(s) == 0)) {
      body = panel(
        JEmptyState(
          kind: JEmptyStateKind.feed,
          title: l10n.feedMyEmptyTitle,
          body: l10n.feedMyEmptyBody,
          actionLabel: l10n.feedPostTitle,
          onAction: () => context.push(Routes.feedPost),
        ),
      );
    } else {
      body = _list(context, m.listingCounts, readOnly: readOnly);
    }

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            feedPageHeader(context, l10n.feedMyListingsTitle),
            Expanded(child: body),
          ],
        ),
      ),
    );
  }

  Widget _list(BuildContext context, FeedListingCounts counts, {required bool readOnly}) {
    final l10n = AppLocalizations.of(context);
    final status = MyListingsScreen.tabs[_tab];
    final provider = myFeedListingsProvider(status);
    final pages = ref.watch(provider);
    final list = pages.value;
    final c = counts.of;
    final Widget items;
    if (pages.hasError && list == null) {
      items = CatalogErrorPanel(
        error: pages.error!,
        title: l10n.feedMyErrorTitle,
        body: l10n.feedMyErrorBody,
        onRetry: () => ref.invalidate(provider),
      );
    } else if (list == null) {
      items = const _Skeleton(tabs: false);
    } else if (list.items.isEmpty) {
      items = Padding(
        padding: const EdgeInsets.symmetric(vertical: JSpace.s24),
        child: Text(
          l10n.feedTabEmpty,
          textAlign: TextAlign.center,
          style: JText.bodyM.copyWith(color: JColors.ink2),
        ),
      );
    } else {
      items = Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        spacing: JSpace.s16,
        children: [
          for (final mine in list.items) MyListingCard(key: ValueKey(mine.listing.id), mine: mine, readOnly: readOnly),
          if (list.loadingMore || list.moreError != null)
            PagedFooter(list: list, onRetry: () => ref.read(provider.notifier).loadMore(retry: true)),
        ],
      );
    }

    return LoadMoreListener(
      onEnd: () => ref.read(provider.notifier).loadMore(),
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(JSpace.s16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          spacing: JSpace.s16,
          children: [
            if (readOnly) JNotice(l10n.feedSellerBannedNotice),
            JTabs(
              labels: [
                l10n.feedTabActive(c(FeedListingStatus.active)),
                l10n.feedTabPaused(c(FeedListingStatus.paused)),
                l10n.feedTabExpired(c(FeedListingStatus.expired)),
                l10n.feedTabRemoved(c(FeedListingStatus.removed)),
              ],
              selected: _tab,
              onSelected: (i) => setState(() {
                _tab = i;
                _focused = true;
              }),
            ),
            items,
            if (!readOnly)
              JButton(label: l10n.feedNewListing, expand: true, onPressed: () => context.push(Routes.feedPost)),
          ],
        ),
      ),
    );
  }
}

/// Figma 131-52304: a sand tabs bar and three card skeletons.
class _Skeleton extends StatelessWidget {
  const _Skeleton({required this.tabs});

  final bool tabs;

  @override
  Widget build(BuildContext context) {
    const row = JSkeletonRow(thumb: 96, bars: [180, 140, 100], crossAxisAlignment: CrossAxisAlignment.start);
    final column = Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      spacing: JSpace.s16,
      children: [
        if (tabs)
          Container(
            height: 48,
            decoration: BoxDecoration(color: JColors.sand, borderRadius: BorderRadius.circular(JRadius.pill)),
          ),
        row,
        row,
        row,
      ],
    );
    return tabs ? SingleChildScrollView(padding: const EdgeInsets.all(JSpace.s16), child: column) : column;
  }
}
