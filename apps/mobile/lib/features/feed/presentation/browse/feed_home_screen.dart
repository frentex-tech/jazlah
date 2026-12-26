import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/feed/presentation/browse/feed_filter_sheet.dart';
import 'package:jazlah/features/feed/presentation/feed_format.dart';
import 'package:jazlah/features/feed/presentation/feed_providers.dart';
import 'package:jazlah/features/feed/presentation/feed_widgets.dart';
import 'package:jazlah/features/feed/presentation/requests/buy_request_card.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «سوق الأعلاف» (FED-MOB-1 #152, Figma 131-48754 … 131-48875): the nearby listings and the board's newest buy
/// requests; any filter (or «الكل») switches to the paged list. Inside the shell, Services active.
class FeedHomeScreen extends ConsumerStatefulWidget {
  const FeedHomeScreen({super.key});

  @override
  ConsumerState<FeedHomeScreen> createState() => _FeedHomeScreenState();
}

class _FeedHomeScreenState extends ConsumerState<FeedHomeScreen> {
  final _search = TextEditingController();

  /// «الكل» on «إعلانات قريبة منك»: the full list with no filter.
  var _all = false;

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  FeedListingFilters get _filters => ref.read(feedListingFiltersProvider);

  void _apply(FeedListingFilters f) {
    // No filter left: back to the home sections.
    if (f.isEmpty) setState(() => _all = false);
    ref.read(feedListingFiltersProvider.notifier).filters = f.isEmpty ? const FeedListingFilters() : f;
  }

  void _query(String text) {
    final q = text.trim();
    _apply(_filters.copyWith(q: q.length < 2 ? null : (q.length > 50 ? q.substring(0, 50) : q)));
  }

  Future<void> _openFilters() async {
    final f = await showFeedFilterSheet(context, _filters);
    if (f != null && mounted) _apply(f);
  }

  void _clear() {
    _search.clear();
    _apply(const FeedListingFilters());
  }

  /// A guest goes to sign-in and comes back to [route].
  void _open(String route) => unawaited(
    context.push(
      ref.read(sessionProvider) == SessionStatus.signedIn
          ? route
          : '${Routes.phone}?from=${Uri.encodeComponent(route)}',
    ),
  );

  /// «انشر إعلانك»: an approved seller posts, anyone else applies first (that screen shows pending/rejected/banned).
  Future<void> _post() async {
    if (ref.read(sessionProvider) != SessionStatus.signedIn) {
      _open(Routes.feedPost);
      return;
    }
    final me = await ref.read(feedMeProvider.future).then<FeedMe?>((m) => m, onError: (_) => null);
    if (!mounted) return;
    _open(me != null && me.isSeller && !me.feedBanned ? Routes.feedPost : Routes.feedSellerApply);
  }

  static bool _filtered(FeedListingFilters f) =>
      f.typeId != null || f.city != null || f.priceMin != null || f.priceMax != null || f.deliveryAvailable;

  /// «إعلانات البرسيم في الرياض» (Figma 131-48791): a one-word Arabic type takes «ال»; the city is an API value.
  String _title(AppLocalizations l10n, FeedListingFilters f, List<FeedType> types) {
    final name = types.where((t) => t.id == f.typeId).firstOrNull?.name.of(context.lang);
    // shortcut: «علف مركز» stays as is (its adjective needs «ال» too, an idafa must not), until the API sends the form.
    final type = name == null || context.lang != 'ar' || name.startsWith('ال') || name.contains(' ') ? name : 'ال$name';
    final city = f.city == null ? null : feedIsolate(f.city!);
    if (type != null && city != null) return l10n.feedFilteredListings(type, city);
    if (type != null) return l10n.feedTypeListings(type);
    if (city != null) return l10n.feedCityListings(city);
    return f.isEmpty ? l10n.feedNearbyListings : l10n.feedSearchResults;
  }

  Widget _controls(AppLocalizations l10n, FeedListingFilters f, List<FeedType> types) => Column(
    crossAxisAlignment: CrossAxisAlignment.stretch,
    children: [
      JSearchBar(
        controller: _search,
        placeholder: l10n.feedSearchHint,
        clearLabel: l10n.clear,
        filterLabel: l10n.filters,
        onFilter: _openFilters,
        onSubmitted: _query,
        onChanged: (v) {
          if (v.isEmpty) _query(v);
        },
      ),
      const SizedBox(height: JSpace.s16),
      Row(
        children: [
          Expanded(
            child: Wrap(
              spacing: JSpace.s8,
              runSpacing: JSpace.s8,
              children: [
                JChip(
                  label: l10n.seeAll,
                  selected: f.typeId == null,
                  onTap: () => _apply(f.copyWith(typeId: null)),
                ),
                for (final t in types)
                  JChip(
                    label: t.name.of(context.lang),
                    selected: f.typeId == t.id,
                    onTap: () => _apply(f.copyWith(typeId: t.id)),
                  ),
              ],
            ),
          ),
          const SizedBox(width: JSpace.s8),
          _FilterButton(label: l10n.filters, active: _filtered(f), onTap: _openFilters),
        ],
      ),
    ],
  );

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final filters = ref.watch(feedListingFiltersProvider);
    final typesAsync = ref.watch(feedTypesProvider);
    final types = typesAsync.value ?? const <FeedType>[];
    final list = _all || !filters.isEmpty;
    final banned = feedBannedOf(ref);

    Widget cards(List<FeedListing> items) => Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        for (final (i, l) in items.indexed) ...[
          if (i > 0) const SizedBox(height: JSpace.s16),
          FeedListingCard(listing: l, onTap: () => unawaited(context.push(Routes.feedListing(l.id)))),
        ],
      ],
    );

    final List<Widget> slivers;
    final Future<void> Function() refresh;
    if (list) {
      final pages = ref.watch(feedListingsProvider);
      refresh = () => quietly(ref.refresh(feedListingsProvider.future));
      slivers = [
        _Body([_controls(l10n, filters, types)], bottom: 0),
        ...pages.when(
          loading: () => [_Body.skeleton(4)],
          error: (e, _) => [
            _Fill(
              CatalogErrorPanel(
                error: e,
                title: l10n.feedErrorTitle,
                body: l10n.feedErrorBody,
                onRetry: () => ref.invalidate(feedListingsProvider),
              ),
            ),
          ],
          data: (page) => page.items.isEmpty
              ? [
                  _Fill(
                    JEmptyState(
                      kind: JEmptyStateKind.search,
                      title: l10n.feedNoResults,
                      body: l10n.feedNoResultsBody,
                      actionLabel: l10n.feedClearFilters,
                      onAction: _clear,
                    ),
                  ),
                ]
              : [
                  _Body([
                    JSectionHeader(
                      title: _title(l10n, filters, types),
                      // Figma 131-48791 shows «الكل» on the filtered list too: it is already the full paged list,
                      // so «الكل» widens it to every listing (the search text and sort kept).
                      actionLabel: _filtered(filters) ? l10n.seeAll : null,
                      onAction: () {
                        _apply(FeedListingFilters(q: filters.q, near: filters.near, sort: filters.sort));
                        setState(() => _all = true);
                      },
                    ),
                    cards(page.items),
                  ], bottom: 0),
                  SliverToBoxAdapter(
                    child: PagedFooter(
                      list: page,
                      onRetry: () => ref.read(feedListingsProvider.notifier).loadMore(retry: true),
                    ),
                  ),
                ],
        ),
      ];
    } else {
      final nearby = ref.watch(feedNearbyProvider);
      final board = ref.watch(feedBoardPreviewProvider).value ?? const <FeedBuyRequest>[];
      refresh = () => quietly(
        Future.wait([
          ref.refresh(feedNearbyProvider.future),
          ref.refresh(feedBoardPreviewProvider.future),
          ref.refresh(feedTypesProvider.future),
        ]),
      );
      slivers = [
        if (typesAsync.isLoading && !typesAsync.hasValue)
          _Body.skeleton(4, controls: true)
        else
          ...nearby.when(
            loading: () => [_Body.skeleton(4, controls: true)],
            error: (e, _) => [
              _Fill(
                CatalogErrorPanel(
                  error: e,
                  title: l10n.feedErrorTitle,
                  body: l10n.feedErrorBody,
                  onRetry: () => ref
                    ..invalidate(feedNearbyProvider)
                    ..invalidate(feedBoardPreviewProvider)
                    ..invalidate(feedTypesProvider),
                ),
              ),
            ],
            data: (items) => [
              if (items.isEmpty)
                _Fill(
                  JEmptyState(
                    kind: JEmptyStateKind.feed,
                    title: l10n.feedEmptyTitle,
                    body: l10n.feedEmptyBody,
                    actionLabel: banned ? null : l10n.feedPostBuyRequest,
                    onAction: banned ? null : () => _open(Routes.feedRequestNew),
                  ),
                )
              else
                _Body([
                  _controls(l10n, filters, types),
                  // R3-3: why «أرسل عرضك» and «انشر إعلانك» are missing.
                  if (banned) JNotice(l10n.feedSellerBannedNotice, tone: JNoticeTone.warning),
                  JSectionHeader(
                    title: l10n.feedNearbyListings,
                    actionLabel: l10n.seeAll,
                    onAction: () {
                      setState(() => _all = true);
                      ref.read(feedListingFiltersProvider.notifier).filters = filters.copyWith(sort: FeedSort.nearest);
                    },
                  ),
                  cards(items),
                  if (board.isNotEmpty) ...[
                    JSectionHeader(
                      title: l10n.feedBuyRequestsSection,
                      actionLabel: l10n.seeAll,
                      onAction: () => unawaited(context.push(Routes.feedRequests)),
                    ),
                    for (final r in board)
                      FeedBuyRequestCard(
                        request: r,
                        onRespond: banned ? null : () => unawaited(respondToBuyRequest(context, ref, r)),
                        onReport: () => unawaited(reportBuyRequest(context, ref, r)),
                      ),
                  ],
                  if (!banned) JButton(label: l10n.feedPostListing, expand: true, onPressed: _post),
                ]),
            ],
          ),
      ];
    }

    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            JAppHeader.page(
              title: l10n.feedMarketTitle,
              cartLabel: l10n.cart,
              onBack: () => popOrHome(context),
              // Figma 131-48754 shows no cart (no payment in the feed): keep the title centred.
              trailing: const SizedBox(width: 44),
            ),
            Expanded(
              child: LoadMoreListener(
                onEnd: () {
                  if (list) unawaited(ref.read(feedListingsProvider.notifier).loadMore());
                },
                child: RefreshIndicator(
                  color: JColors.ember,
                  onRefresh: refresh,
                  child: CustomScrollView(physics: const AlwaysScrollableScrollPhysics(), slivers: slivers),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

/// The body column: pad 16, gap 16.
class _Body extends StatelessWidget {
  const _Body(this.children, {this.bottom = JSpace.s16});

  /// Figma 131-48812: the search and chip bars (with [controls]) and [cards] skeleton cards.
  factory _Body.skeleton(int cards, {bool controls = false}) {
    Widget bar(double height) => Container(
      height: height,
      decoration: BoxDecoration(color: JColors.sand, borderRadius: BorderRadius.circular(JRadius.pill)),
    );
    return _Body([
      if (controls) ...[bar(48), bar(44)],
      for (var i = 0; i < cards; i++) const FeedCardSkeleton(),
    ]);
  }

  final List<Widget> children;
  final double bottom;

  @override
  Widget build(BuildContext context) => SliverPadding(
    padding: EdgeInsets.fromLTRB(JSpace.s16, JSpace.s16, JSpace.s16, bottom),
    sliver: SliverList.list(
      children: [
        for (final (i, c) in children.indexed) ...[if (i > 0) const SizedBox(height: JSpace.s16), c],
      ],
    ),
  );
}

/// A state panel centred in the space left.
class _Fill extends StatelessWidget {
  const _Fill(this.child);

  final Widget child;

  @override
  Widget build(BuildContext context) => SliverFillRemaining(hasScrollBody: false, child: Center(child: child));
}

/// The 44 round filter button beside the chips; brand filled while filters are applied (Figma 131-48791).
class _FilterButton extends StatelessWidget {
  const _FilterButton({required this.label, required this.active, required this.onTap});

  final String label;
  final bool active;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Semantics(
    button: true,
    selected: active,
    label: label,
    excludeSemantics: true,
    child: GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: onTap,
      child: Container(
        width: 44,
        height: 44,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: active ? JColors.brand : JColors.paper,
          shape: BoxShape.circle,
          border: Border.all(color: JColors.line),
        ),
        child: Icon(JIcons.slidersHorizontal, size: 20, color: active ? JColors.paper : JColors.ink),
      ),
    ),
  );
}
