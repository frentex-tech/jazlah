import 'package:flutter/material.dart';
import 'package:jazlah/app/router/router.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/l10n/app_localizations.dart';

// shortcut: a placeholder so the routes compile; the screen's own task replaces it.
class ListingDetailScreen extends StatelessWidget {
  const ListingDetailScreen({required this.id, super.key});

  final String id;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: JAppHeader.page(title: l10n.feedMarketTitle, cartLabel: l10n.cart, onBack: () => popOrHome(context)),
      ),
    );
  }
}
