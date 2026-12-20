import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/charity/presentation/charity_screens.dart';
import 'package:jazlah/features/cms/presentation/cms_popup.dart';
import 'package:jazlah/l10n/app_localizations.dart';

enum MainTab { home, services, orders, account }

/// The tabs (Figma `Bottom tab bar`, home at the start). Services (a placeholder until OCC-MOB-1 #124) is left
/// out of the bar for the 1.0 release; add it back to [_paths] and the items when it lands.
class MainShell extends StatelessWidget {
  const MainShell({required this.location, required this.child, super.key});

  final String location;
  final Widget child;

  static const List<String> _paths = [Routes.home, Routes.orders, Routes.account];

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final active = _paths.lastIndexWhere(location.startsWith).clamp(0, _paths.length - 1);
    return Scaffold(
      // Managed pop-ups (CMS-MOB-1), once per app run, behind `content`.
      body: CmsPopupGate(child: child),
      bottomNavigationBar: JBottomTabBar(
        activeIndex: active,
        onTap: (i) => context.go(_paths[i]),
        items: [
          JBottomTabItem(icon: JIcons.house, activeIcon: JIcons.houseFill, label: l10n.tabHome),
          JBottomTabItem(icon: JIcons.receipt, activeIcon: JIcons.receiptFill, label: l10n.tabOrders),
          JBottomTabItem(icon: JIcons.user, activeIcon: JIcons.userFill, label: l10n.tabAccount),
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

/// The Services tab: build 4's "coming soon", with the Sahm Al-Khair card on top once the `charity` flag is on.
class ServicesTab extends ConsumerWidget {
  const ServicesTab({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    if (!ref.watch(featureOnProvider(Feature.charity))) return const PlaceholderTab(tab: MainTab.services);
    final l10n = AppLocalizations.of(context);
    return SafeArea(
      bottom: false,
      child: Column(
        children: [
          JAppHeader.page(title: l10n.tabServices, cartLabel: l10n.cart),
          const Padding(padding: EdgeInsets.all(JSpace.s16), child: CharityServiceCard()),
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
