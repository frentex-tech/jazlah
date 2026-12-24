import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/adha/presentation/adha_providers.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/cart/presentation/cart_providers.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/catalog/presentation/catalog_providers.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/cms/domain/cms.dart';
import 'package:jazlah/features/cms/presentation/cms_link.dart';
import 'package:jazlah/features/cms/presentation/cms_providers.dart';
import 'package:jazlah/features/location/presentation/choose_location.dart';
import 'package:jazlah/features/location/presentation/location_providers.dart';
import 'package:jazlah/features/location/presentation/map_picker_screen.dart';
import 'package:jazlah/features/notifications/presentation/notifications_providers.dart';
import 'package:jazlah/features/occasions/presentation/occasions_gate.dart';
import 'package:jazlah/features/stories/presentation/stories_providers.dart';
import 'package:jazlah/features/stories/presentation/story_widgets.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// Home (Figma 118-6999 and its states): location header, banners, categories, best sellers and
/// partner stores. Asks for a location once per session while none is set.
class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

/// The automatic prompt runs once per app session, not on every return to the tab.
bool _askedThisSession = false;

class _HomeScreenState extends ConsumerState<HomeScreen> with WidgetsBindingObserver {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) unawaited(ref.read(selectedLocationProvider.notifier).recheck());
      if (!mounted || _askedThisSession || ref.read(selectedLocationProvider) != null) return;
      _askedThisSession = true;
      unawaited(chooseLocation(context, ref));
    });
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      unawaited(ref.read(selectedLocationProvider.notifier).recheck());
      // adha §3.1: an admin change to the season shows within a minute.
      ref
        ..invalidate(unreadNotificationsProvider)
        ..invalidate(adhaSeasonProvider);
      if (ref.read(sessionProvider) == SessionStatus.signedIn) {
        unawaited(ref.read(deviceRegistrationProvider).retry());
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final location = ref.watch(selectedLocationProvider);
    final feed = ref.watch(homeFeedProvider);
    // Watched here so the stories load alongside the feed, not after it.
    final hasStories = ref.watch(storiesProvider).value?.isNotEmpty ?? false;
    final search = JSearchBar(
      placeholder: l10n.homeSearchHint,
      clearLabel: l10n.clear,
      filterLabel: l10n.filters,
      onTap: () => context.push(Routes.search),
      onFilter: () => context.push(Routes.search),
    );
    final children = <Widget>[
      // Outside every zone the app still browses; pickup replaces delivery.
      if (location != null && !location.covered)
        LocationBanner(
          text: l10n.locHomeOutOfCoverage,
          actionLabel: l10n.homeChangeAddress,
          onAction: () => chooseLocation(context, ref),
        ),
      ...feed.when(
        loading: () => [search, ..._loading()],
        error: (e, _) => [
          CatalogErrorPanel(
            error: e,
            title: l10n.homeErrorTitle,
            body: l10n.homeErrorBody,
            onRetry: () => ref.invalidate(homeFeedProvider),
          ),
        ],
        data: (f) => f.isEmpty
            ? [
                JEmptyState(
                  kind: JEmptyStateKind.location,
                  title: l10n.homeEmptyTitle,
                  body: l10n.homeEmptyBody,
                  actionLabel: l10n.homeChangeAddress,
                  onAction: () => chooseLocation(context, ref),
                ),
              ]
            : [
                if (f.storesPaused) CatalogNotice(l10n.homeStoresPaused),
                search,
                // The Adha season (the `adha` flag and a season to show): one banner into the landing.
                if (ref.watch(adhaVisibleProvider)) _adhaBanner(l10n),
                // Only when there are stories: an empty slot would still take the list's 16 gap.
                if (hasStories) const StoryRow(),
                ..._sections(context, f),
              ],
      ),
    ];
    return SafeArea(
      bottom: false,
      child: Column(
        children: [
          JAppHeader.home(
            title: l10n.appName,
            location: location?.line.isNotEmpty ?? false ? location!.line : l10n.locChoose,
            notificationsLabel: l10n.menuNotifications,
            notificationCount: ref.watch(unreadNotificationsProvider).value ?? 0,
            cartLabel: l10n.cart,
            onLocationTap: () => chooseLocation(context, ref),
            onNotifications: () => context.push(Routes.notifications),
            onCart: () => openCart(context),
            cartCount: ref.watch(cartCountProvider),
          ),
          Expanded(
            child: RefreshIndicator(
              color: JColors.ember,
              onRefresh: () {
                ref
                  ..invalidate(storiesProvider)
                  ..invalidate(adhaSeasonProvider);
                return quietly(ref.refresh(homeFeedProvider.future));
              },
              child: ListView.separated(
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.all(JSpace.s16),
                itemCount: children.length,
                separatorBuilder: (_, _) => const SizedBox(height: JSpace.s16),
                itemBuilder: (_, i) => children[i],
              ),
            ),
          ),
        ],
      ),
    );
  }

  List<Widget> _loading() => [
    Container(
      height: 160,
      decoration: BoxDecoration(color: JColors.sand, borderRadius: BorderRadius.circular(JRadius.lg)),
    ),
    TileRows(children: [for (var i = 0; i < 4; i++) const CategorySkeletonTile()]),
    const ProductSkeletonRow(),
  ];

  Widget _adhaBanner(AppLocalizations l10n) {
    final year = ref.watch(adhaSeasonProvider).value!.hijriYear;
    return _Banners(
      [
        HomeBanner(
          id: 'adha-season',
          tag: LocalizedText(l10n.adhaBannerTag, l10n.adhaBannerTag),
          title: LocalizedText(l10n.adhaBannerTitle(year), l10n.adhaBannerTitle(year)),
          body: LocalizedText(l10n.adhaBannerBody, l10n.adhaBannerBody),
          imageUrl: 'assets/images/lamb-raw.jpg',
        ),
      ],
      onOpen: (_) {},
      onTap: () => context.push(Routes.adha),
    );
  }

  /// The brand's own promos, on the bundled design photos.
  static List<HomeBanner> _promos(AppLocalizations l10n) => [
    HomeBanner(
      id: 'promo-delivery',
      tag: LocalizedText(l10n.homePromoTag, l10n.homePromoTag),
      title: LocalizedText(l10n.homePromoDeliveryTitle, l10n.homePromoDeliveryTitle),
      body: LocalizedText(l10n.homePromoDeliveryBody, l10n.homePromoDeliveryBody),
      imageUrl: 'assets/images/steaks-dark.jpg',
    ),
    HomeBanner(
      id: 'promo-fresh',
      title: LocalizedText(l10n.homePromoFreshTitle, l10n.homePromoFreshTitle),
      body: LocalizedText(l10n.homePromoFreshBody, l10n.homePromoFreshBody),
      imageUrl: 'assets/images/lamb-raw.jpg',
    ),
    HomeBanner(
      id: 'promo-stores',
      title: LocalizedText(l10n.homePromoStoresTitle, l10n.homePromoStoresTitle),
      body: LocalizedText(l10n.homePromoStoresBody, l10n.homePromoStoresBody),
      imageUrl: 'assets/images/butchers.jpg',
    ),
  ];

  List<Widget> _sections(BuildContext context, HomeFeed f) {
    final l10n = AppLocalizations.of(context);
    final cards = f.bestSellers;
    return [
      // Managed banners while `content` is on (none live: no row); else the brand promos, as before CMS-MOB-1.
      if (switch (ref.watch(cmsBannersProvider).value) {
            null => f.banners.isNotEmpty ? f.banners : _promos(l10n),
            final managed => [
              for (final b in managed)
                HomeBanner(id: b.id, imageUrl: context.lang == 'en' ? b.imageEnUrl : b.imageArUrl, link: b.link),
            ],
          }
          case final banners when banners.isNotEmpty)
        _Banners(banners, onOpen: (link) => openCmsLink(context, ref, link)),
      // «ذبائح المناسبات» (OCC-MOB-1 #124), only with `occasions` on: no slot, so no gap, while off.
      if (ref.watch(featureOnProvider(Feature.occasions))) const OccasionsServiceCard(),
      if (f.categories.isNotEmpty) ...[
        JSectionHeader(
          title: l10n.homeCategories,
          actionLabel: l10n.seeAll,
          onAction: () => context.push(Routes.categories),
        ),
        Column(
          children: [
            for (var i = 0; i < f.categories.length; i += 3) ...[
              if (i > 0) const SizedBox(height: JSpace.s12),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  for (var j = i; j < i + 3; j++) ...[
                    if (j > i) const SizedBox(width: JSpace.s12),
                    Expanded(child: j < f.categories.length ? _CategoryPhoto(f.categories[j]) : const SizedBox()),
                  ],
                ],
              ),
            ],
          ],
        ),
      ],
      if (cards.isNotEmpty) ...[
        JSectionHeader(
          title: l10n.homeBestSellers,
          actionLabel: l10n.seeAll,
          onAction: () => context.push(Routes.search),
        ),
        // The product grid's rows (ProductGrid), inside the list's own 16 padding.
        Column(
          children: [
            for (var i = 0; i < cards.length; i += 2) ...[
              if (i > 0) const SizedBox(height: JSpace.s12),
              SizedBox(
                height: ProductGrid.extent,
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Expanded(child: ProductTile(cards[i])),
                    const SizedBox(width: JSpace.s12),
                    Expanded(child: i + 1 < cards.length ? ProductTile(cards[i + 1]) : const SizedBox()),
                  ],
                ),
              ),
            ],
          ],
        ),
      ],
      if (f.partnerStores.isNotEmpty) ...[
        JSectionHeader(
          title: l10n.homePartnerStores,
          actionLabel: l10n.seeAll,
          onAction: () => context.push(Routes.stores),
        ),
        // Bleeds to the screen edges so the next card peeks in, inviting a swipe.
        // shortcut: the 16 px bleed strips draw but take no touches (outside the list's padded bounds);
        // move the row out of the padded list if that matters (#373).
        SizedBox(
          height: StoreFeatureCard.height,
          child: OverflowBox(
            maxWidth: MediaQuery.sizeOf(context).width,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              padding: const EdgeInsets.symmetric(horizontal: JSpace.s16),
              itemCount: f.partnerStores.length,
              separatorBuilder: (_, _) => const SizedBox(width: JSpace.s12),
              itemBuilder: (_, i) => StoreFeatureCard(f.partnerStores[i]),
            ),
          ),
        ),
      ],
    ];
  }
}

/// Home category tile: a rounded photo with the name under it on the page, light and quick to scan.
class _CategoryPhoto extends StatelessWidget {
  const _CategoryPhoto(this.category);

  final Category category;

  @override
  Widget build(BuildContext context) {
    final name = category.name.of(context.lang);
    return Semantics(
      button: true,
      label: name,
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () => context.push(Routes.category(category.id), extra: name),
        child: Column(
          children: [
            AspectRatio(
              aspectRatio: 1.15,
              child: Container(
                clipBehavior: Clip.antiAlias,
                decoration: BoxDecoration(
                  color: JColors.sand,
                  borderRadius: BorderRadius.circular(JRadius.md),
                  border: Border.all(color: JColors.line),
                ),
                child: CatalogImage(category.imageUrl),
              ),
            ),
            const SizedBox(height: JSpace.s8),
            Text(
              name,
              maxLines: 2,
              textAlign: TextAlign.center,
              overflow: TextOverflow.ellipsis,
              style: JText.labelM,
            ),
          ],
        ),
      ),
    );
  }
}

/// Banners carousel with page dots.
class _Banners extends StatefulWidget {
  const _Banners(this.banners, {required this.onOpen, this.onTap});

  final List<HomeBanner> banners;
  final ValueChanged<CmsLink> onOpen;

  /// Every banner opens this instead of its link (the Adha season banner).
  final VoidCallback? onTap;

  @override
  State<_Banners> createState() => _BannersState();
}

class _BannersState extends State<_Banners> {
  final _pages = PageController();
  Timer? _auto;
  int _index = 0;

  // Turns every 5 s; a swipe restarts the wait so the customer is never fought. Never with a screen reader
  // or reduced motion: the page must not move while it is being read (WCAG 2.2.2).
  bool _still = false;

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _still = MediaQuery.accessibleNavigationOf(context) || MediaQuery.disableAnimationsOf(context);
    _restart();
  }

  @override
  void didUpdateWidget(_Banners old) {
    super.didUpdateWidget(old);
    if (old.banners.length == widget.banners.length) return;
    _index = _index.clamp(0, widget.banners.length - 1);
    _restart();
  }

  void _restart() {
    _auto?.cancel();
    if (_still || widget.banners.length < 2) return;
    _auto = Timer.periodic(const Duration(seconds: 5), (_) {
      if (!_pages.hasClients) return;
      final next = (_index + 1) % widget.banners.length;
      unawaited(_pages.animateToPage(next, duration: const Duration(milliseconds: 450), curve: Curves.easeInOut));
    });
  }

  /// A managed banner opens its link; the brand's promos open nothing.
  Widget _tappable(HomeBanner b, Widget page) => widget.onTap == null && b.link == null
      ? page
      : Semantics(
          button: true,
          child: GestureDetector(onTap: widget.onTap ?? () => widget.onOpen(b.link!), child: page),
        );

  @override
  void dispose() {
    _auto?.cancel();
    _pages.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final lang = context.lang;
    return Column(
      children: [
        SizedBox(
          height: 168,
          child: NotificationListener<UserScrollNotification>(
            onNotification: (_) {
              _restart();
              return false;
            },
            child: PageView(
              controller: _pages,
              onPageChanged: (i) => setState(() => _index = i),
              children: [
                for (final b in widget.banners)
                  _tappable(
                    b,
                    Container(
                      clipBehavior: Clip.antiAlias,
                      decoration: BoxDecoration(borderRadius: BorderRadius.circular(22)),
                      child: Stack(
                        fit: StackFit.expand,
                        children: [
                          CatalogImage(b.imageUrl),
                          if (b.title != null) ...[
                            const DecoratedBox(
                              decoration: BoxDecoration(
                                gradient: LinearGradient(
                                  begin: AlignmentDirectional.topStart,
                                  end: AlignmentDirectional.bottomEnd,
                                  colors: [Color(0x8C240809), Color(0xEB240809)],
                                ),
                              ),
                            ),
                            Padding(
                              padding: const EdgeInsets.symmetric(horizontal: JSpace.s20, vertical: 18),
                              child: Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  if (b.tag != null) ...[
                                    Container(
                                      height: 22,
                                      padding: const EdgeInsets.symmetric(horizontal: 10),
                                      decoration: BoxDecoration(
                                        color: JColors.goldLight,
                                        borderRadius: BorderRadius.circular(JRadius.pill),
                                      ),
                                      child: Row(
                                        mainAxisSize: MainAxisSize.min,
                                        children: [
                                          const Icon(JIcons.starFill, size: 12, color: JColors.brandDeep),
                                          const SizedBox(width: 6),
                                          Text(
                                            b.tag!.of(lang),
                                            style: JText.raw(11, FontWeight.w700, color: JColors.brandDeep),
                                          ),
                                        ],
                                      ),
                                    ),
                                    const SizedBox(height: 6),
                                  ],
                                  Text(
                                    b.title!.of(lang),
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: JText.raw(22, FontWeight.w700, color: JColors.paper).copyWith(
                                      fontFamily: JText.displayFamily,
                                    ),
                                  ),
                                  if (b.body != null) ...[
                                    const SizedBox(height: 6),
                                    Text(
                                      b.body!.of(lang),
                                      maxLines: 2,
                                      overflow: TextOverflow.ellipsis,
                                      style: JText.raw(12, FontWeight.w400, color: JColors.paper),
                                    ),
                                  ],
                                ],
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
        if (widget.banners.length > 1) ...[
          const SizedBox(height: JSpace.s16),
          Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              for (var i = 0; i < widget.banners.length; i++) ...[
                if (i > 0) const SizedBox(width: JSpace.s8),
                AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  width: i == _index ? 28 : 8,
                  height: 8,
                  decoration: BoxDecoration(
                    color: i == _index ? JColors.ember : JColors.line,
                    borderRadius: BorderRadius.circular(JRadius.pill),
                  ),
                ),
              ],
            ],
          ),
        ],
      ],
    );
  }
}
