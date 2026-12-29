import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'package:jazlah/app/providers.dart';
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/time/time_range.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/adha/domain/adha.dart' show riyadhDay;
import 'package:jazlah/features/adha/presentation/adha_widgets.dart' show adhaDateText;
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/visits/domain/visit.dart';
import 'package:jazlah/l10n/app_localizations.dart';

/// «50.00 ر.س».
String visitPrice(AppLocalizations l10n, int halalas) => l10n.productPrice(formatHalalas(halalas));

/// «10:00 ص» for a Riyadh `HH:mm`, the app's one clock format.
String visitClock(AppLocalizations l10n, String hm) => clock12(l10n, hm);

/// «الخميس 19 نوفمبر 2026» for a Riyadh `yyyy-MM-dd`.
String visitDayText(BuildContext context, String date) => adhaDateText(context, date);

/// «الخميس 6 يناير 2027، 4:00 م» for an instant, in Riyadh time.
String visitInstantText(BuildContext context, DateTime instant) {
  final l10n = AppLocalizations.of(context);
  final r = instant.toUtc().add(const Duration(hours: 3));
  final hm = '${r.hour.toString().padLeft(2, '0')}:${r.minute.toString().padLeft(2, '0')}';
  return '${visitDayText(context, riyadhDay(instant))}${context.lang == 'en' ? ', ' : '، '}${visitClock(l10n, hm)}';
}

String visitStatusText(AppLocalizations l10n, VisitStatus s) => switch (s) {
  VisitStatus.pendingPayment => l10n.visitsStatusPendingPayment,
  VisitStatus.booked => l10n.visitsStatusBooked,
  VisitStatus.checkedIn => l10n.visitsStatusCheckedIn,
  VisitStatus.completed => l10n.visitsStatusCompleted,
  VisitStatus.cancelled => l10n.visitsStatusCancelled,
  VisitStatus.noShow => l10n.visitsStatusNoShow,
  VisitStatus.expired => l10n.visitsStatusExpired,
  VisitStatus.unknown => l10n.visitsStatusUnknown,
};

/// Directions to the farm: Apple Maps on iOS with the coordinates, the API's Google Maps link elsewhere (D7).
Uri visitDirectionsUri(VisitFarm farm, TargetPlatform platform) => platform == TargetPlatform.iOS
    ? Uri.https('maps.apple.com', '/', {'daddr': '${farm.point.latitude},${farm.point.longitude}'})
    : Uri.parse(farm.directionsUrl);

Future<void> openVisitDirections(BuildContext context, WidgetRef ref, VisitFarm farm) async {
  if (!await ref.read(urlLauncherProvider)(visitDirectionsUri(farm, defaultTargetPlatform)) && context.mounted) {
    showJToast(context, message: AppLocalizations.of(context).orderMapsFailed, kind: JToastKind.error);
  }
}

Future<void> callVisitFarm(BuildContext context, WidgetRef ref, String phone) async {
  if (!await ref.read(urlLauncherProvider)(Uri(scheme: 'tel', path: phone)) && context.mounted) {
    showJToast(context, message: AppLocalizations.of(context).visitsCallFailed, kind: JToastKind.error);
  }
}

enum VisitNoteKind { success, info, warning, danger }

/// The Figma `banner`: an icon, a title and an optional body; success and info sit on sand.
class VisitNote extends StatelessWidget {
  const VisitNote({required this.kind, required this.title, super.key, this.body});

  final VisitNoteKind kind;
  final String title;
  final String? body;

  @override
  Widget build(BuildContext context) {
    final (IconData icon, Color fg, Color bg) = switch (kind) {
      VisitNoteKind.success => (JIcons.checkCircleFill, JColors.success, JColors.sand),
      VisitNoteKind.info => (JIcons.infoFill, JColors.info, JColors.sand),
      VisitNoteKind.warning => (JIcons.warningFill, JColors.warning, JColors.warningBg),
      VisitNoteKind.danger => (JIcons.warningCircleFill, JColors.danger, JColors.dangerBg),
    };
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: JSpace.s16, vertical: JSpace.s12),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(JRadius.md)),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 24, color: fg),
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
}

/// The status pill: sand and ink, danger for the ends that lost the visit (Figma «مؤكد» / «ملغي»).
class VisitStatusPill extends StatelessWidget {
  const VisitStatusPill(this.status, {super.key});

  final VisitStatus status;

  @override
  Widget build(BuildContext context) {
    final bad = const {VisitStatus.cancelled, VisitStatus.expired, VisitStatus.noShow}.contains(status);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: JSpace.s12, vertical: JSpace.s4),
      decoration: BoxDecoration(
        color: bad ? JColors.dangerBg : JColors.sand,
        borderRadius: BorderRadius.circular(JRadius.pill),
      ),
      child: Text(
        visitStatusText(AppLocalizations.of(context), status),
        style: JText.labelM.copyWith(color: bad ? JColors.danger : JColors.ink),
      ),
    );
  }
}

/// The farm card (Figma `farm`): the photo (cover, else logo), the name, the address and «4.8 · مزرعة معتمدة».
class VisitFarmCard extends StatelessWidget {
  const VisitFarmCard({required this.vendor, super.key, this.onTap, this.trailing});

  final VisitVendor vendor;
  final VoidCallback? onTap;

  /// Under the rating (the fee in the farms list).
  final Widget? trailing;

  @override
  Widget build(BuildContext context) {
    final l10n = AppLocalizations.of(context);
    final lang = context.lang;
    final where = vendor.farm?.address ?? vendor.city;
    final rating = vendor.ratingAverage;
    return JCard(
      onTap: onTap,
      child: Row(
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(JRadius.md),
            // The sand behind it covers the moment the photo is still loading.
            child: SizedBox.square(
              dimension: 72,
              child: ColoredBox(color: JColors.sand, child: CatalogImage(vendor.coverImageUrl ?? vendor.logoUrl)),
            ),
          ),
          const SizedBox(width: JSpace.s12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(vendor.name.of(lang), style: JText.labelM),
                if (where != null) ...[
                  const SizedBox(height: JSpace.s4),
                  Text(where, style: JText.bodyM.copyWith(color: JColors.ink2)),
                ],
                const SizedBox(height: JSpace.s4),
                Row(
                  children: [
                    const Icon(JIcons.starFill, size: 16, color: JColors.goldText),
                    const SizedBox(width: JSpace.s4),
                    Flexible(
                      child: Text(
                        rating != null && vendor.ratingCount > 0
                            ? l10n.visitsRatingVerified(rating.toStringAsFixed(1))
                            : l10n.visitsVerified,
                        style: JText.bodyM,
                      ),
                    ),
                  ],
                ),
                if (trailing != null) ...[const SizedBox(height: JSpace.s4), trailing!],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

/// The farm on a map (Figma `map`, 168 high): Google Maps with a key, the mock map without; not interactive.
class VisitMap extends ConsumerWidget {
  const VisitMap({required this.farm, super.key});

  final VisitFarm farm;

  @override
  Widget build(BuildContext context, WidgetRef ref) => IgnorePointer(
    child: ClipRRect(
      borderRadius: BorderRadius.circular(JRadius.md),
      child: SizedBox(
        height: 168,
        child: MapPicker(
          initial: farm.point,
          onIdle: (_) {},
          pin: const JMapPin(type: JMapPinType.address),
          useGoogle: ref.watch(envProvider).hasMapsKey,
        ),
      ),
    ),
  );
}

/// A label and its value on one line (Figma `row`).
class VisitRow extends StatelessWidget {
  const VisitRow(this.label, this.value, {super.key});

  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => Row(
    crossAxisAlignment: CrossAxisAlignment.start,
    children: [
      Text(label, style: JText.bodyM.copyWith(color: JColors.ink2)),
      const SizedBox(width: JSpace.s12),
      Expanded(
        child: Text(value, style: JText.bodyM, textAlign: TextAlign.end),
      ),
    ],
  );
}
