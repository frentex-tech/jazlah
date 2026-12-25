import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/time/relative_time.dart';
import 'package:jazlah/features/stories/presentation/story_widgets.dart';
import 'package:jazlah/l10n/app_localizations.dart';

void main() {
  final ar = lookupAppLocalizations(const Locale('ar'));
  final en = lookupAppLocalizations(const Locale('en'));
  final now = DateTime(2026, 12, 25, 15);
  DateTime ago(Duration d) => now.subtract(d);

  test('minutes, hours, yesterday, days', () {
    expect(relativeTime(ar, ago(Duration.zero), now: now), 'الآن');
    expect(relativeTime(ar, ago(const Duration(hours: 2)), now: now), 'قبل ساعتين');
    expect(relativeTime(ar, ago(const Duration(hours: 30)), now: now), 'أمس');
    expect(relativeTime(en, ago(const Duration(hours: 30)), now: now), 'yesterday');
    expect(relativeTime(ar, ago(const Duration(days: 3)), now: now), 'قبل 3 أيام');
  });

  test('stories keep «قبل يوم»', () {
    expect(storyAgo(ar, ago(const Duration(hours: 30)), now: now), 'قبل يوم');
  });
}
