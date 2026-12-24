import 'package:flutter/material.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/checkout/presentation/checkout_screen.dart' show clockText, dayText;
import 'package:jazlah/features/occasions/domain/occasion.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// The wizard and the detail write the window alike: «نصل بين 8 و10 صباحًا».
String occasionWindowText(AppLocalizations l10n, String start, String end, {required bool delivery}) {
  bool pm(String t) => int.parse(t.split(':').first) >= 12;
  final from = clockText(l10n, start, period: pm(start) != pm(end));
  final to = clockText(l10n, end);
  return delivery ? l10n.occArrivalWindow(from, to) : l10n.occPickupWindow(from, to);
}

/// The §3 client text of a status; null for one this app does not know.
String? occasionStatusLabel(AppLocalizations l10n, OccasionStatus s) => switch (s) {
  OccasionStatus.needsQuote => l10n.occStatusNeedsQuote,
  OccasionStatus.quoted => l10n.occStatusQuoted,
  OccasionStatus.accepted => l10n.occStatusAccepted,
  OccasionStatus.depositPaid => l10n.occStatusDepositPaid,
  OccasionStatus.scheduled => l10n.occStatusScheduled,
  OccasionStatus.fulfilled => l10n.occStatusFulfilled,
  OccasionStatus.cancelled => l10n.occStatusCancelled,
  OccasionStatus.expired => l10n.occStatusExpired,
  OccasionStatus.unknown => null,
};

/// Why the team reviews the request before pricing it; null when it is not reviewed.
String? occasionReviewText(AppLocalizations l10n, String? reason) => switch (reason) {
  OccasionReviewReason.carcasses => l10n.occReviewCarcasses,
  OccasionReviewReason.amount => l10n.occReviewAmount,
  OccasionReviewReason.notes => l10n.occReviewNotes,
  OccasionReviewReason.changeRequest => l10n.occReviewChange,
  _ => null,
};

/// The status pill (nothing for an unknown status).
Widget occasionStatusBadge(AppLocalizations l10n, OccasionStatus s) {
  final label = occasionStatusLabel(l10n, s);
  if (label == null) return const SizedBox.shrink();
  final type = switch (s) {
    OccasionStatus.needsQuote || OccasionStatus.accepted => JBadgeType.warning,
    OccasionStatus.quoted || OccasionStatus.depositPaid => JBadgeType.info,
    OccasionStatus.scheduled || OccasionStatus.fulfilled => JBadgeType.success,
    OccasionStatus.cancelled || OccasionStatus.expired => JBadgeType.danger,
    OccasionStatus.unknown => JBadgeType.neutral,
  };
  return JBadge(label: label, type: type, size: JBadgeSize.s);
}

/// A Riyadh `yyyy-MM-dd` as «الأربعاء 14 يناير».
String occasionDayText(BuildContext context, String day) => dayText(context, DateTime.parse(day));

/// A label and a value on one line; the value keeps its width, the label wraps.
class OccasionKv extends StatelessWidget {
  const OccasionKv(this.label, this.value, {super.key, this.bold = false});

  final String label;
  final String value;
  final bool bold;

  @override
  Widget build(BuildContext context) => Row(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Expanded(
        child: Text(label, style: bold ? JText.labelM : JText.bodyM.copyWith(color: JColors.ink2)),
      ),
      const SizedBox(width: JSpace.s8),
      Text(value, style: bold ? JText.h3 : JText.labelM),
    ],
  );
}

/// A warning or info note with a title and a body (Figma `note`).
class OccasionNote extends StatelessWidget {
  const OccasionNote({required this.title, super.key, this.body, this.warn = true});

  final String title;
  final String? body;
  final bool warn;

  @override
  Widget build(BuildContext context) => Container(
    padding: const EdgeInsets.all(JSpace.s12),
    decoration: BoxDecoration(
      color: warn ? JColors.warningBg : JColors.infoBg,
      borderRadius: BorderRadius.circular(JRadius.sm),
      border: Border.all(color: warn ? JColors.warning : JColors.info),
    ),
    child: Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title, style: JText.labelM.copyWith(color: warn ? JColors.warning : JColors.info)),
        if (body != null) ...[
          const SizedBox(height: JSpace.s4),
          Text(body!, style: JText.bodyM.copyWith(color: JColors.ink2)),
        ],
      ],
    ),
  );
}
