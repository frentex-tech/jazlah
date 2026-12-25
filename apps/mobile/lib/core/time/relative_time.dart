import 'package:jazlah/l10n/app_localizations.dart';

/// The one "time ago" format of the app: «الآن», «قبل ساعتين», «أمس», «قبل 3 أيام».
/// [yesterday] false keeps «قبل يوم» for the one-day case (stories' original output).
String relativeTime(AppLocalizations l10n, DateTime at, {DateTime? now, bool yesterday = true}) {
  final d = (now ?? DateTime.now()).difference(at);
  if (d.inHours < 1) return l10n.storyAgoMinutes(d.inMinutes.clamp(0, 59));
  if (d.inDays < 1) return l10n.storyAgoHours(d.inHours);
  if (yesterday && d.inDays == 1) return l10n.relativeYesterday;
  return l10n.storyAgoDays(d.inDays);
}
