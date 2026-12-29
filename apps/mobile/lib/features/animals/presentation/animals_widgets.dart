import 'package:flutter/material.dart';
import 'package:intl/intl.dart' show DateFormat;
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/animals/domain/animal.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/checkout/domain/fulfilment.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «خروف نعيمي · 0142»; the tag is isolated, so «12-A» is not reversed in Arabic.
String animalTitle(BuildContext context, Animal a) =>
    AppLocalizations.of(context).animalName(a.name.of(context.lang), '\u2066${a.tagNumber}\u2069');

/// `48` → «48 كجم».
String animalWeight(AppLocalizations l10n, num kg) => formatWeight(l10n, (kg * 1000).round());

/// [day] is the scheduled day; without it (a visit's animals) the label is «مجدول» alone.
String animalStatusLabel(BuildContext context, AnimalStatus status, {String? day}) {
  final l10n = AppLocalizations.of(context);
  return switch (status) {
    AnimalStatus.reserved => l10n.animalStatusReserved,
    AnimalStatus.depositPaid => l10n.animalStatusDepositPaid,
    AnimalStatus.scheduled when day != null => l10n.animalStatusScheduled(
      DateFormat('d MMMM', context.lang).format(calendarDate(day)),
    ),
    AnimalStatus.linkedOccasion => l10n.animalStatusLinked,
    AnimalStatus.slaughtered => l10n.animalStatusSlaughtered,
    AnimalStatus.cancelled => l10n.animalStatusCancelled,
    AnimalStatus.scheduled => l10n.animalStatusScheduledNoDay,
    AnimalStatus.unknown => l10n.animalStatusUnknown,
  };
}

/// Figma `Banner` (131-73744, 131-73990): r18, pad 12/16, a 24 filled icon, a title and a muted body.
class AnimalBanner extends StatelessWidget {
  const AnimalBanner({
    required this.icon,
    required this.iconColor,
    required this.background,
    required this.title,
    super.key,
    this.body,
  });

  const AnimalBanner.error({required this.title, required this.body, super.key})
    : icon = JIcons.warningCircleFill,
      iconColor = JColors.danger,
      background = JColors.dangerBg;

  final IconData icon;
  final Color iconColor;
  final Color background;
  final String title;
  final String? body;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: JSpace.s16, vertical: JSpace.s12),
    decoration: BoxDecoration(color: background, borderRadius: BorderRadius.circular(JRadius.md)),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 24, color: iconColor),
        const SizedBox(width: JSpace.s12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title, style: JText.labelM),
              if (body != null) ...[
                const SizedBox(height: JSpace.s4),
                Text(body!, style: JText.bodyM.copyWith(color: JColors.ink2)),
              ],
            ],
          ),
        ),
      ],
    ),
  );
}

/// The animal screens' frame: header, scrolling [children] 12 apart, and the [button] pinned at the bottom.
class AnimalPage extends StatelessWidget {
  const AnimalPage({
    required this.title,
    required this.onBack,
    required this.children,
    super.key,
    this.button,
    this.onRefresh,
    this.tabBar = false,
  });

  final String title;
  final VoidCallback? onBack;
  final List<Widget> children;
  final Widget? button;
  final Future<void> Function()? onRefresh;

  /// Inside the tab shell, which already keeps clear of the bottom inset.
  final bool tabBar;

  @override
  Widget build(BuildContext context) {
    final inset = tabBar ? 0.0 : MediaQuery.viewPaddingOf(context).bottom;
    final list = ListView(
      padding: EdgeInsets.fromLTRB(
        JSpace.s16,
        JSpace.s16,
        JSpace.s16,
        JSpace.s16 + (button == null ? inset : 0),
      ),
      physics: onRefresh == null ? null : const AlwaysScrollableScrollPhysics(),
      children: [
        for (final (i, c) in children.indexed) ...[if (i > 0) const SizedBox(height: JSpace.s12), c],
      ],
    );
    return Scaffold(
      body: SafeArea(
        bottom: false,
        child: Column(
          children: [
            JAppHeader.page(title: title, cartLabel: AppLocalizations.of(context).cart, onBack: onBack),
            Expanded(
              child: onRefresh == null
                  ? list
                  : RefreshIndicator(color: JColors.ember, onRefresh: onRefresh!, child: list),
            ),
            if (button != null)
              Padding(
                padding: EdgeInsets.fromLTRB(JSpace.s16, 0, JSpace.s16, JSpace.s16 + inset),
                child: button,
              ),
          ],
        ),
      ),
    );
  }
}
