import 'package:jazlah/l10n/app_localizations.dart';

/// «2:00 م» / "2:00 PM" from a Riyadh `HH:mm`, shown as is. Noon is «12:00 م», midnight «12:00 ص».
String clock12(AppLocalizations l10n, String hhmm) {
  final [h, m] = hhmm.split(':');
  final hour = int.parse(h) % 24;
  return '${hour % 12 == 0 ? 12 : hour % 12}:$m ${hour >= 12 ? l10n.clockPmShort : l10n.clockAmShort}';
}

/// The one window format of the app (Adha, occasions, checkout, orders): «من 2:00 م إلى 6:00 م» / "2:00 PM – 6:00 PM".
String timeRange(AppLocalizations l10n, String start, String end) =>
    l10n.timeRange(clock12(l10n, start), clock12(l10n, end));
