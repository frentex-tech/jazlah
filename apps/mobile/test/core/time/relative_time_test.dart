import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:jazlah/core/time/relative_time.dart';
import 'package:jazlah/features/stories/presentation/story_widgets.dart';
import 'package:jazlah/l10n/app_localizations.dart';

void main() {
  setUpAll(initializeDateFormatting);
  final ar = lookupAppLocalizations(const Locale('ar'));
  final en = lookupAppLocalizations(const Locale('en'));
  final now = DateTime(2026, 12, 25, 15);
  DateTime ago(Duration d) => now.subtract(d);

  test('minutes, hours, yesterday, days', () {
    expect(relativeTime(ar, ago(Duration.zero), now: now), 'الآن');
    expect(relativeTime(ar, ago(const Duration(hours: 2)), now: now), 'قبل ساعتين');
    expect(relativeTime(ar, ago(const Duration(hours: 30)), now: now), 'أمس');
    expect(relativeTime(en, ago(const Duration(hours: 30)), now: now), 'Yesterday');
    expect(relativeTime(ar, ago(const Duration(days: 3)), now: now), 'قبل 3 أيام');
  });

  test('stories keep «قبل يوم»', () {
    expect(storyAgo(ar, ago(const Duration(hours: 30)), now: now), 'قبل يوم');
  });

  group('conversation list and day separator (Riyadh)', () {
    // 2026-12-25 (Friday) 12:00 UTC = 15:00 Riyadh.
    final n = DateTime.utc(2026, 12, 25, 12);

    test('today shows the clock, then yesterday, weekday, date', () {
      expect(conversationTime(ar, DateTime.utc(2026, 12, 25, 7, 42), now: n), '10:42 ص');
      expect(conversationTime(ar, DateTime.utc(2026, 12, 24, 7), now: n), 'أمس');
      expect(conversationTime(ar, DateTime.utc(2026, 12, 20, 7), now: n), 'الأحد');
      expect(conversationTime(en, DateTime.utc(2026, 12, 20, 7), now: n), 'Sunday');
      expect(conversationTime(ar, DateTime.utc(2026, 10, 28, 7), now: n), '28/10/2026');
    });

    test('Riyadh midnight decides the day, not UTC', () {
      // 22:00 UTC on the 24th is 01:00 on the 25th in Riyadh: today.
      expect(daySeparator(ar, DateTime.utc(2026, 12, 24, 22), now: n), 'اليوم');
      expect(daySeparator(ar, DateTime.utc(2026, 12, 24, 20), now: n), 'أمس');
      expect(daySeparator(ar, DateTime.utc(2026, 10, 28, 7), now: n), '28 أكتوبر 2026');
      expect(daySeparator(en, DateTime.utc(2026, 10, 28, 7), now: n), '28 October 2026');
    });
  });
}
