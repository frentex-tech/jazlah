import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/features/feed/domain/feed.dart';
import 'package:jazlah/features/feed/presentation/feed_format.dart';
import 'package:jazlah/l10n/app_localizations.dart';

void main() {
  final ar = lookupAppLocalizations(const Locale('ar'));
  final en = lookupAppLocalizations(const Locale('en'));

  test('units, weights and Arabic plurals', () {
    expect(feedUnitWithWeight(ar, FeedUnit.bale, 20), 'بالة 20 كجم');
    expect(feedUnitWithWeight(ar, FeedUnit.ton, null), 'طن');
    expect(feedQuantity(ar, 120, FeedUnit.bale), '120 بالة');
    expect(feedQuantity(ar, 2, FeedUnit.bag), '2 كيس');
    expect(feedQuantity(ar, 5, FeedUnit.bag), '5 أكياس');
    expect(feedQuantity(en, 5, FeedUnit.bag), '5 bags');
  });

  test('prices', () {
    expect(feedPricePerKg(ar, 190), '1.90 ر.س للكجم');
    expect(feedPricePerKg(ar, null), isNull);
  });

  test('distance and reasons', () {
    expect(feedDistance(ar, 12.4), '12 كم');
    expect(feedDistance(ar, null), isNull);
    // Whole km; under half a km reads as the same place (no distance).
    expect((feedWholeKm(0.4), feedWholeKm(0.6), feedWholeKm(12.5)), (null, 1, 13));
    expect(feedDistance(ar, 0.3), isNull);
    expect(feedReasonText(feedRemovalLabel(ar, FeedRemovalReason.misleading), null), 'سعر أو وصف مضلل');
    expect(feedReasonText('سبب آخر', 'مكرر'), 'سبب آخر: مكرر');
  });

  test('seller avatar letter (F-5): the first meaningful word, without «ال» / «لل»', () {
    expect(feedSellerInitial('مؤسسة وادي الخير للأعلاف'), 'و');
    expect(feedSellerInitial('مؤسسة الواحة للأعلاف'), 'و');
    expect(feedSellerInitial('شركة للأعلاف المتحدة'), 'أ');
    expect(feedSellerInitial('مزارع حائل الخضراء'), 'م');
    expect(feedSellerInitial('مؤسسة'), 'م');
    expect(feedSellerInitial('green farm Co.'), 'G');
    expect(feedSellerInitial('Est. Wadi Feed'), 'W');
    expect(feedSellerInitial('  '), '');
  });
}
