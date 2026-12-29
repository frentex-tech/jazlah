import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/adha/presentation/adha_providers.dart';
import 'package:jazlah/features/cart/presentation/cart_screen.dart' show CartCard;
import 'package:jazlah/features/charity/presentation/charity_screens.dart';
import 'package:jazlah/features/chat/presentation/chat_providers.dart';
import 'package:jazlah/features/cms/presentation/cms_popup.dart';
import 'package:jazlah/features/occasions/presentation/occasions_gate.dart';
import 'package:jazlah/l10n/app_localizations.dart';

enum MainTab { home, services, orders, account }

/// The tabs (Figma `Bottom tab bar`, home at the start). Services shows only with `kitchens`, `occasions`, `feed`,
/// `chat` or `visits` on, or an Adha season to show («موسم الأضحى»), so with the flags off the bar is the 1.0 one.
class MainShell extends ConsumerWidget {
  const MainShell({required this.location, required this.child, super.key});

  final String location;
  final Widget child;

  static String _path(MainTab t) => switch (t) {
    MainTab.home => Routes.home,
    MainTab.services => Routes.services,
    MainTab.orders => Routes.orders,
    MainTab.account => Routes.account,
  };

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    final tabs = [
      for (final t in MainTab.values)
        if (t != MainTab.services ||
            ref.watch(featureOnProvider(Feature.kitchens)) ||
            ref.watch(featureOnProvider(Feature.occasions)) ||
            ref.watch(featureOnProvider(Feature.feed)) ||
            ref.watch(featureOnProvider(Feature.chat)) ||
            ref.watch(featureOnProvider(Feature.visits)) ||
            ref.watch(adhaVisibleProvider))
          t,
    ];
    // «مواشيّ» sits under the orders tab (Figma 131-73517), though its path is an account page.
    final at = location == Routes.animals ? Routes.orders : location;
    final active = tabs.lastIndexWhere((t) => at.startsWith(_path(t))).clamp(0, tabs.length - 1);
    return Scaffold(
      // Managed pop-ups (CMS-MOB-1), once per app run, behind `content`.
      body: CmsPopupGate(child: child),
      bottomNavigationBar: JBottomTabBar(
        activeIndex: active,
        onTap: (i) => context.go(_path(tabs[i])),
        items: [
          for (final t in tabs)
            switch (t) {
              MainTab.home => JBottomTabItem(icon: JIcons.house, activeIcon: JIcons.houseFill, label: l10n.tabHome),
              MainTab.services => JBottomTabItem(
                icon: JIcons.squaresFour,
                activeIcon: JIcons.squaresFourFill,
                label: l10n.tabServices,
              ),
              MainTab.orders => JBottomTabItem(
                icon: JIcons.receipt,
                activeIcon: JIcons.receiptFill,
                label: l10n.tabOrders,
              ),
              MainTab.account => JBottomTabItem(icon: JIcons.user, activeIcon: JIcons.userFill, label: l10n.tabAccount),
            },
        ],
      ),
    );
  }
}

/// shortcut: a "coming soon" panel for tabs whose screens belong to later tasks: services OCC-MOB-1 (#124).
class PlaceholderTab extends StatelessWidget {
  const PlaceholderTab({required this.tab, super.key});

  final MainTab tab;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final title = switch (tab) {
      MainTab.home => l10n.tabHome,
      MainTab.services => l10n.tabServices,
      MainTab.orders => l10n.tabOrders,
      MainTab.account => l10n.tabAccount,
    };
    return SafeArea(
      bottom: false,
      child: Column(
        children: [
          JAppHeader.page(title: title, cartLabel: l10n.cart),
          Expanded(
            child: Center(
              child: JEmptyState(
                kind: tab == MainTab.orders ? JEmptyStateKind.orders : JEmptyStateKind.search,
                title: l10n.comingSoonTitle,
                body: l10n.comingSoonBody,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

/// The Services tab: build 4's "coming soon", with «موسم الأضحى» first while there is an Adha season to show, then
/// «ذبائح المناسبات» (and «مناسباتي») once `occasions` is on,
/// «الأطباق الجاهزة» once `kitchens` is on, «سوق الأعلاف» once `feed` is on, «زيارات المزارع» once `visits` is
/// on and the Sahm Al-Khair card once `charity` is on.
class ServicesTab extends ConsumerWidget {
  const ServicesTab({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final charity = ref.watch(featureOnProvider(Feature.charity));
    final kitchens = ref.watch(featureOnProvider(Feature.kitchens));
    final occasions = ref.watch(featureOnProvider(Feature.occasions));
    final adha = ref.watch(adhaVisibleProvider);
    final feed = ref.watch(featureOnProvider(Feature.feed));
    final chat = ref.watch(featureOnProvider(Feature.chat));
    final visits = ref.watch(featureOnProvider(Feature.visits));
    final tiles = [
      if (adha) const AdhaServiceCard(),
      if (occasions) ...const [OccasionsServiceCard(), MyOccasionsLink()],
      if (kitchens) const CookedDishesServiceCard(),
      if (feed) const FeedServiceCard(),
      if (chat) const ChatsServiceCard(),
      if (visits) const VisitsServiceCard(),
      if (charity) const CharityServiceCard(),
    ];
    if (tiles.isEmpty) return const PlaceholderTab(tab: MainTab.services);
    final l10n = AppLocalizations.of(context);
    return SafeArea(
      bottom: false,
      child: Column(
        children: [
          JAppHeader.page(title: l10n.tabServices, cartLabel: l10n.cart),
          // With every service on, the cards leave too little room for "coming soon" on a small phone: the whole tab
          // scrolls, and the empty state still centres in the room left when there is enough.
          Expanded(
            child: CustomScrollView(
              slivers: [
                SliverPadding(
                  padding: const EdgeInsets.all(JSpace.s16),
                  sliver: SliverList.list(
                    children: [
                      for (final (i, tile) in tiles.indexed) ...[
                        if (i > 0) const SizedBox(height: JSpace.s12),
                        tile,
                      ],
                    ],
                  ),
                ),
                SliverFillRemaining(
                  hasScrollBody: false,
                  child: Center(
                    child: JEmptyState(
                      kind: JEmptyStateKind.search,
                      title: l10n.comingSoonTitle,
                      body: l10n.comingSoonBody,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// The «موسم الأضحى» row on the Services tab (Figma script 90's "adha banner"), into the season landing.
class AdhaServiceCard extends StatelessWidget {
  const AdhaServiceCard({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return _ServiceRow(
      icon: JIcons.calendarBlank,
      title: l10n.adhaServiceTitle,
      subtitle: l10n.adhaServiceSubtitle,
      route: Routes.adha,
    );
  }
}

/// The «الأطباق الجاهزة» row on the Services tab, like the Sahm Al-Khair one.
class CookedDishesServiceCard extends StatelessWidget {
  const CookedDishesServiceCard({super.key});

  @override
  Widget build(BuildContext context) => _ServiceRow(
    icon: JIcons.cookingPot,
    title: AppLocalizations.of(context).cookedDishes,
    route: Routes.cookedDishes,
  );
}

/// The «سوق الأعلاف» row on the Services tab, into the feed's browse.
class FeedServiceCard extends StatelessWidget {
  const FeedServiceCard({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return _ServiceRow(
      icon: JIcons.grains,
      title: l10n.feedMarketTitle,
      subtitle: l10n.feedMarketSubtitle,
      route: Routes.feed,
    );
  }
}

/// The «زيارات المزارع» row on the Services tab (the `visits` flag), into the farms offering visits.
class VisitsServiceCard extends StatelessWidget {
  const VisitsServiceCard({super.key});

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return _ServiceRow(
      icon: JIcons.calendarBlank,
      title: l10n.visitsServiceTitle,
      subtitle: l10n.visitsServiceSubtitle,
      route: Routes.visits,
    );
  }
}

/// The «المحادثات» row (Figma 227-43938 `chat row`, the `chat` flag): the conversations list, with the unread count.
class ChatsServiceCard extends ConsumerWidget {
  const ChatsServiceCard({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final l10n = AppLocalizations.of(context);
    return _ServiceRow(
      icon: JIcons.chatsCircle,
      title: l10n.chatTitle,
      subtitle: l10n.chatServiceSubtitle,
      route: Routes.chats,
      badge: ref.watch(chatUnreadProvider),
    );
  }
}

class _ServiceRow extends StatelessWidget {
  const _ServiceRow({required this.icon, required this.title, required this.route, this.subtitle, this.badge = 0});

  final IconData icon;
  final String title;
  final String? subtitle;
  final String route;

  /// An unread count beside the caret; hidden at 0.
  final int badge;

  @override
  Widget build(BuildContext context) {
    return Semantics(
      button: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: () => context.push(route),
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
                  child: Icon(icon, size: 22, color: JColors.brand),
                ),
                const SizedBox(width: JSpace.s12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(title, style: JText.h3),
                      if (subtitle != null) Text(subtitle!, style: JText.bodyM.copyWith(color: JColors.ink2)),
                    ],
                  ),
                ),
                if (badge > 0) ...[
                  Container(
                    constraints: const BoxConstraints(minWidth: 21),
                    height: 18,
                    padding: const EdgeInsets.symmetric(horizontal: JSpace.s4),
                    alignment: Alignment.center,
                    decoration: const BoxDecoration(
                      color: JColors.ember,
                      borderRadius: BorderRadius.all(Radius.circular(JRadius.pill)),
                    ),
                    child: Text(badge > 99 ? '99+' : '$badge', style: JText.caption.copyWith(color: JColors.paper)),
                  ),
                  const SizedBox(width: JSpace.s8),
                ],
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

/// shortcut: a pushed "coming soon" page with a back button, for routes whose screens belong to later
/// tasks (notifications NOT-MOB-1 #105).
class ComingSoonPage extends StatelessWidget {
  const ComingSoonPage({required this.title, super.key});

  final String title;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            JAppHeader.page(
              title: title,
              cartLabel: l10n.cart,
              onBack: () => popOrHome(context),
            ),
            Expanded(
              child: Center(
                child: JEmptyState(
                  kind: JEmptyStateKind.search,
                  title: l10n.comingSoonTitle,
                  body: l10n.comingSoonBody,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
