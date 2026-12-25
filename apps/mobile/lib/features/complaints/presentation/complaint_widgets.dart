import 'dart:io';

import 'package:flutter/material.dart';
import 'package:intl/intl.dart' show DateFormat;
import 'package:jazlah/app/theme/theme.dart';
import 'package:jazlah/core/time/time_range.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/catalog/presentation/catalog_widgets.dart';
import 'package:jazlah/features/complaints/domain/complaint.dart';
import 'package:jazlah/features/orders/presentation/order_widgets.dart';
import 'package:jazlah/l10n/app_localizations.dart';

String complaintTypeLabel(AppLocalizations l10n, ComplaintType t) => switch (t) {
  ComplaintType.quality => l10n.complaintTypeQuality,
  ComplaintType.missing => l10n.complaintTypeMissing,
  ComplaintType.late => l10n.complaintTypeLate,
  ComplaintType.other => l10n.complaintTypeOther,
};

/// «قيد المراجعة» (info), «تم الحل» (success), «مغلقة» (neutral).
Widget complaintStatusBadge(AppLocalizations l10n, ComplaintStatus s) => switch (s) {
  ComplaintStatus.open || ComplaintStatus.inReview => JBadge(label: l10n.complaintInReview, type: JBadgeType.info),
  ComplaintStatus.resolved => JBadge(label: l10n.complaintResolved, type: JBadgeType.success),
  ComplaintStatus.rejected => JBadge(label: l10n.complaintClosed),
};

/// «اليوم، 10:42 ص» on the day itself, else «28 أكتوبر 2026» (Riyadh time).
String complaintWhen(BuildContext context, DateTime at, DateTime now) {
  final l10n = AppLocalizations.of(context);
  final r = at.toUtc().add(const Duration(hours: 3));
  final time = clock12(l10n, '${r.hour.toString().padLeft(2, '0')}:${r.minute.toString().padLeft(2, '0')}');
  if (riyadhToday(at) == riyadhToday(now)) return l10n.ordersTodayAt(time);
  return '${r.day} ${DateFormat('MMMM', Localizations.localeOf(context).languageCode).format(r)} ${r.year}';
}

/// A complaint photo: an https URL from the API, or a file on the device (just picked, or in the mock).
class ComplaintPhoto extends StatelessWidget {
  const ComplaintPhoto(this.path, {super.key, this.width = 88, this.height = 88});

  final String path;
  final double width;
  final double height;

  @override
  Widget build(BuildContext context) => ClipRRect(
    borderRadius: BorderRadius.circular(JRadius.sm),
    child: SizedBox(
      width: width,
      height: height,
      child: path.startsWith('http') || path.startsWith('assets/')
          ? CatalogImage(path)
          : Image.file(
              File(path),
              fit: BoxFit.cover,
              excludeFromSemantics: true,
              errorBuilder: (_, _, _) => const ColoredBox(color: JColors.sand),
            ),
    ),
  );
}
