import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/time/time_range.dart';
import 'package:jazlah/features/occasions/presentation/occasion_detail_widgets.dart';
import 'package:jazlah/l10n/app_localizations.dart';

// QA N-2: one window format in the whole app; noon is «م», midnight «ص».
void main() {
  final ar = lookupAppLocalizations(const Locale('ar'));
  final en = lookupAppLocalizations(const Locale('en'));

  test('clock12: noon, midnight and afternoon', () {
    expect(clock12(ar, '12:00'), '12:00 م');
    expect(clock12(ar, '00:00'), '12:00 ص');
    expect(clock12(ar, '14:00'), '2:00 م');
    expect(clock12(ar, '09:30'), '9:30 ص');
    expect(clock12(en, '12:00'), '12:00 PM');
    expect(clock12(en, '00:00'), '12:00 AM');
    expect(clock12(en, '14:00'), '2:00 PM');
  });

  test('timeRange: «من 2:00 م إلى 6:00 م» / "2:00 PM – 6:00 PM"', () {
    expect(timeRange(ar, '14:00', '18:00'), 'من 2:00 م إلى 6:00 م');
    expect(timeRange(ar, '08:00', '12:00'), 'من 8:00 ص إلى 12:00 م');
    expect(timeRange(ar, '00:00', '02:00'), 'من 12:00 ص إلى 2:00 ص');
    expect(timeRange(en, '14:00', '18:00'), '2:00 PM – 6:00 PM');
    expect(timeRange(en, '08:00', '12:00'), '8:00 AM – 12:00 PM');
  });

  test('the occasion sentences use the same range', () {
    expect(occasionWindowText(ar, '08:00', '10:00', delivery: true), 'نصل من 8:00 ص إلى 10:00 ص');
    expect(occasionWindowText(en, '16:00', '18:00', delivery: false), 'Pick up 4:00 PM – 6:00 PM');
  });
}
