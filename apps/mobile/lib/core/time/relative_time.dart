import 'package:intl/intl.dart';
import 'package:jazlah/core/time/time_range.dart';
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

DateTime _riyadh(DateTime t) => t.toUtc().add(const Duration(hours: 3));

/// Calendar days between two Riyadh times (0 = today).
int _daysAgo(DateTime r, DateTime n) =>
    DateTime.utc(n.year, n.month, n.day).difference(DateTime.utc(r.year, r.month, r.day)).inDays;

/// Conversation list time (Riyadh): today «10:42 ص», «أمس», a weekday within 7 days («الأحد»), else «28/10/2026».
String conversationTime(AppLocalizations l10n, DateTime at, {DateTime? now}) {
  final r = _riyadh(at);
  final days = _daysAgo(r, _riyadh(now ?? DateTime.now()));
  if (days <= 0) return clock12(l10n, '${r.hour.toString().padLeft(2, '0')}:${r.minute.toString().padLeft(2, '0')}');
  if (days == 1) return l10n.relativeYesterday;
  if (days < 7) return DateFormat('EEEE', l10n.localeName).format(r);
  return '${r.day}/${r.month}/${r.year}';
}

/// Chat day separator (Riyadh): «اليوم», «أمس», a weekday within 7 days, else «28 أكتوبر 2026».
String daySeparator(AppLocalizations l10n, DateTime at, {DateTime? now}) {
  final r = _riyadh(at);
  final days = _daysAgo(r, _riyadh(now ?? DateTime.now()));
  if (days <= 0) return l10n.ordersToday;
  if (days == 1) return l10n.relativeYesterday;
  if (days < 7) return DateFormat('EEEE', l10n.localeName).format(r);
  return '${r.day} ${DateFormat('MMMM', l10n.localeName).format(r)} ${r.year}';
}
