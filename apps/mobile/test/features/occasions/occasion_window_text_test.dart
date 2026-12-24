import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/features/occasions/presentation/occasion_detail_widgets.dart';
import 'package:jazlah/l10n/app_localizations.dart';

void main() {
  // QA F-9: the wizard and the detail write the same window the same way.
  test('one window format for the wizard and the detail', () {
    final ar = lookupAppLocalizations(const Locale('ar'));
    final en = lookupAppLocalizations(const Locale('en'));
    expect(occasionWindowText(ar, '08:00', '10:00', delivery: true), 'نصل بين 8 و10 ${ar.clockAm}');
    expect(occasionWindowText(ar, '10:00', '13:30', delivery: true), 'نصل بين 10 ${ar.clockAm} و1:30 ${ar.clockPm}');
    expect(occasionWindowText(en, '16:00', '18:00', delivery: false), en.occPickupWindow('4', '6 ${en.clockPm}'));
  });
}
