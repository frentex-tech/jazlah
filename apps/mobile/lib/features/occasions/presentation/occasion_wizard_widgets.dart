import 'package:flutter/material.dart';
import 'package:intl/intl.dart' show DateFormat;

import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/checkout/domain/fulfilment.dart' show calendarDate;
import 'package:jazlah/features/checkout/presentation/checkout_widgets.dart' show dayText;
import 'package:jazlah/features/occasions/domain/occasion.dart';
import 'package:jazlah/features/occasions/presentation/occasion_detail_widgets.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// Wizard step 1: a type card (photo or the sand placeholder, name, description), two per row.
class OccasionTypeCard extends StatelessWidget {
  const OccasionTypeCard({required this.type, required this.selected, required this.onTap, super.key});

  final OccasionType type;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final lang = context.lang;
    return Semantics(
      button: true,
      selected: selected,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: onTap,
        child: Container(
          clipBehavior: Clip.antiAlias,
          decoration: BoxDecoration(
            color: JColors.paper,
            borderRadius: BorderRadius.circular(JRadius.md),
            border: Border.all(color: selected ? JColors.ember : JColors.line, width: selected ? 2 : 1),
          ),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              SizedBox(
                height: 96,
                child: type.imageUrl == null
                    ? const ColoredBox(
                        color: JColors.sand,
                        child: Center(child: Icon(JIcons.image, size: 32, color: JColors.ink2)),
                      )
                    : CatalogImage(type.imageUrl),
              ),
              Padding(
                padding: const EdgeInsets.all(JSpace.s12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(type.name.of(lang), style: JText.labelM),
                    if (type.description case final d?) ...[
                      const SizedBox(height: JSpace.s4),
                      Text(d.of(lang), style: JText.bodyM.copyWith(color: JColors.ink2)),
                    ],
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

/// Figma `banner`: warning / danger tint, icon, title and body.
class OccasionBanner extends StatelessWidget {
  const OccasionBanner({required this.title, this.body, this.danger = false, super.key});

  final String title;
  final String? body;
  final bool danger;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: JSpace.s16, vertical: JSpace.s12),
    decoration: BoxDecoration(
      color: danger ? JColors.dangerBg : JColors.warningBg,
      borderRadius: BorderRadius.circular(JRadius.md),
    ),
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(
          danger ? JIcons.warningCircle : JIcons.warningFill,
          size: 24,
          color: danger ? JColors.danger : JColors.warning,
        ),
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

/// The days from `earliestDate`: available ones are tappable; full and closed ones are drawn but can't be chosen.
class OccasionDayStrip extends StatelessWidget {
  const OccasionDayStrip({required this.days, required this.selected, required this.onTap, super.key});

  final List<AvailabilityDay> days;
  final String? selected;
  final ValueChanged<String> onTap;

  @override
  Widget build(BuildContext context) => SingleChildScrollView(
    scrollDirection: Axis.horizontal,
    child: Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        for (final (i, d) in days.indexed) ...[
          if (i > 0) const SizedBox(width: JSpace.s8),
          _DayCell(day: d, selected: d.date == selected, onTap: () => onTap(d.date)),
        ],
      ],
    ),
  );
}

class _DayCell extends StatelessWidget {
  const _DayCell({required this.day, required this.selected, required this.onTap});

  final AvailabilityDay day;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final d = calendarDate(day.date);
    final open = day.status == OccasionDayStatus.available;
    final chosen = selected && open;
    final fg = chosen ? JColors.paper : (open ? JColors.ink : JColors.ink2);
    final reason = switch (day.status) {
      OccasionDayStatus.full => l10n.occDayFull,
      OccasionDayStatus.closed => l10n.occDayClosed,
      OccasionDayStatus.available => null,
    };
    return Semantics(
      button: open,
      enabled: open,
      selected: chosen,
      label: [dayText(context, d), ?reason].join(context.lang == 'en' ? ', ' : '، '),
      excludeSemantics: true,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        onTap: open ? onTap : null,
        child: Container(
          constraints: const BoxConstraints(minWidth: 64, minHeight: 76),
          padding: const EdgeInsets.symmetric(horizontal: JSpace.s4, vertical: JSpace.s8),
          decoration: BoxDecoration(
            color: chosen ? JColors.ember : (open ? JColors.paper : JColors.sand),
            borderRadius: BorderRadius.circular(JRadius.md),
            border: open && !chosen ? Border.all(color: JColors.line) : null,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                DateFormat(context.lang == 'en' ? 'EEE' : 'EEEE', context.lang).format(d),
                style: JText.caption.copyWith(color: fg),
              ),
              Text('${d.day}', style: JText.h3.copyWith(color: fg)),
              if (day.status == OccasionDayStatus.full) Icon(JIcons.usersThree, size: 14, color: fg),
              if (day.status == OccasionDayStatus.closed) Icon(JIcons.lockSimple, size: 14, color: fg),
            ],
          ),
        ),
      ),
    );
  }
}

/// The paper card with an icon, a title and a line under it (arrival time, pickup point).
class OccasionInfoCard extends StatelessWidget {
  const OccasionInfoCard({required this.icon, required this.title, this.body, super.key});

  final IconData icon;
  final String title;
  final String? body;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.symmetric(horizontal: JSpace.s16, vertical: JSpace.s12),
    decoration: BoxDecoration(
      color: JColors.paper,
      borderRadius: BorderRadius.circular(JRadius.md),
      border: Border.all(color: JColors.line),
    ),
    child: Row(
      children: [
        Icon(icon, size: 24, color: JColors.ember),
        const SizedBox(width: JSpace.s12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(title, style: JText.bodyL),
              if (body != null) ...[
                const SizedBox(height: 2),
                Text(body!, style: JText.bodyM.copyWith(color: JColors.ink2)),
              ],
            ],
          ),
        ),
      ],
    ),
  );
}

/// The live estimate: the API's breakdown rows as sent, the total with the `vat` row's label under it (inside the
/// total, never added), deposit and balance. Nothing is added up here. A request the team reviews shows why instead
/// of the split (its deposit is not final); a null [estimate] is loading.
class OccasionEstimateCard extends StatelessWidget {
  const OccasionEstimateCard({required this.estimate, super.key});

  final OccasionEstimate? estimate;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final lang = context.lang;
    String money(int h) => '${formatHalalas(h)} ${l10n.currency}';
    Widget row(String k, String v, {bool bold = false}) => Padding(
      padding: const EdgeInsets.only(top: JSpace.s8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Expanded(
            child: Text(k, style: bold ? JText.labelM : JText.bodyM.copyWith(color: JColors.ink2)),
          ),
          const SizedBox(width: JSpace.s8),
          Text(v, style: bold ? JText.h3 : JText.bodyM),
        ],
      ),
    );
    final e = estimate;
    final vat = e?.breakdown.where((b) => b.kind == BreakdownKind.vat).firstOrNull;
    final review = e == null || !e.needsQuote ? null : occasionReviewText(l10n, e.reviewReason);
    return JCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(l10n.occEstimate, style: JText.h3),
          if (e == null) ...[
            const SizedBox(height: JSpace.s8),
            const JSkeletonRow(),
          ] else ...[
            for (final b in e.breakdown)
              if (b.kind != BreakdownKind.vat) row(b.label.of(lang), money(b.amountHalalas)),
            const Padding(
              padding: EdgeInsets.only(top: JSpace.s8),
              child: Divider(height: 1, color: JColors.line),
            ),
            row(l10n.occTotal, money(e.totalHalalas), bold: true),
            // As the quote card: the `vat` row's label under the total, never a summed row.
            Text(vat?.label.of(lang) ?? l10n.occVatIncluded, style: JText.caption.copyWith(color: JColors.muted)),
            if (e.needsQuote) ...[
              const SizedBox(height: JSpace.s8),
              OccasionNote(title: review ?? l10n.occAwaitingQuoteTitle, body: l10n.occQuoteNote),
            ] else if (e.depositHalalas > 0) ...[
              row(l10n.occDepositAtAccept(e.depositPct), money(e.depositHalalas)),
              row(l10n.occBalance, money(e.balanceHalalas)),
            ],
          ],
        ],
      ),
    );
  }
}
