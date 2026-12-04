import 'dart:async';

import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:intl/date_symbol_data_local.dart';
import 'package:jazla_api/jazla_api.dart' show JazlaApi, OrderResponseDto;
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/checkout/data/api_order_repository.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/orders/presentation/order_detail_screen.dart';
import 'package:jazlah/features/orders/presentation/order_widgets.dart';
import 'package:jazlah/features/orders/presentation/orders_providers.dart';
import 'package:jazlah/features/tracking/domain/order_tracking.dart';
import 'package:jazlah/features/tracking/presentation/tracking_cards.dart';
import 'package:jazlah/l10n/app_localizations_en.dart';

import '../../helpers/fake_api.dart';
import '../../helpers/pump_screen.dart';

final at = DateTime.utc(2026, 12, 3, 10);
OrderDetail detail(
  String status, {
  OrderTracking? tracking,
  FreshnessRecord? freshness,
  List<OrderStatusChange>? history,
  String? cancelReason,
}) => OrderDetail(
  order: orderFrom(OrderResponseDto.fromJson(orderJson('o1', status: status))),
  history: history ?? [OrderStatusChange(status, at)],
  tracking: tracking,
  freshness: freshness,
  cancelReason: cancelReason,
);

ApiOrderRepository repository(FakeHttp http) =>
    ApiOrderRepository(JazlaApi(dio: Dio(BaseOptions(baseUrl: 'https://api.test'))..httpClientAdapter = http));
Future<void> until(WidgetTester tester, bool Function() ready) async {
  for (var i = 0; i < 100; i++) {
    if (ready()) return;
    await tester.pump(const Duration(milliseconds: 20));
  }
  fail('Expected request/response did not complete');
}

Future<void> screen(WidgetTester tester, Widget child, {List<dynamic> overrides = const [], String lang = 'ar'}) async {
  await tester.pumpScreen(child, overrides: overrides, prefs: {'locale': lang, 'onboardingSeen': true});
  addTearDown(() => tester.pumpWidget(const SizedBox.shrink()));
  await tester.pump();
}

Future<void> tap(WidgetTester tester, Finder target) async {
  await tester.ensureVisible(target);
  await tester.pumpAndSettle();
  await tester.tap(target);
  await tester.pumpAndSettle();
}

void main() {
  setUpAll(initializeDateFormatting);
  const labels = {
    'pending_payment': 'Awaiting payment',
    'new': 'Order received',
    'confirmed': 'Confirmed',
    'preparing': 'Slaughter and preparation',
    'ready': 'Ready for delivery',
    'picked_up': 'Picked up by courier',
    'out_for_delivery': 'On the way to you',
    'collected': 'Collected',
    'delivered': 'Delivered',
    'delivery_failed': 'Delivery failed',
    'returned': 'Returned',
    'cancelled': 'Cancelled',
  };
  for (final entry in labels.entries) {
    test('timeline highlights ${entry.key} with its real timestamp', () {
      final timeline = orderTimeline(AppLocalizationsEn(), detail(entry.key))!;
      final current = timeline.$1[timeline.$2 - 1];
      expect(current.title, entry.value);
      expect(current.time, contains('1:00 PM'));
      expect(current.time, contains('2026'));
      if (['cancelled', 'delivery_failed', 'returned', 'collected', 'delivered'].contains(entry.key)) {
        expect(timeline.$2, timeline.$1.length);
      }
    });
  }

  test('retry transitions are retained, sorted, and not fabricated', () {
    final d = detail(
      'returned',
      history: [
        OrderStatusChange('returned', at.add(const Duration(hours: 3))),
        OrderStatusChange('picked_up', at),
        OrderStatusChange('delivery_failed', at.add(const Duration(hours: 1))),
        OrderStatusChange('out_for_delivery', at.add(const Duration(hours: 2))),
      ],
    );
    final timeline = orderTimeline(AppLocalizationsEn(), d)!;
    expect(timeline.$1.map((s) => s.title), [
      'Picked up by courier',
      'Delivery failed',
      'On the way to you',
      'Returned',
    ]);
    expect(timeline.$2, 4);
  });

  test('customer detail maps cancellation reason and keeps absent freshness null', () async {
    final json = orderJson('o1', status: 'cancelled')..['cancelReason'] = 'Vendor cannot fulfil order';
    final http = FakeHttp((_) => json);
    final result = await repository(http).detail('o1');
    expect(result.cancelReason, 'Vendor cannot fulfil order');
    expect(result.tracking, isNull);
    expect(result.freshness, isNull);
    expect(http.requests.single.path, '/v1/customer/orders/o1');
  });

  test('customer detail maps signed freshness proof using the response content type', () async {
    const photo = 'https://media.test/proof-photo?signature=photo-fixture';
    const video = 'https://media.test/proof-video?signature=video-fixture';
    const stamp = 'https://media.test/vet-stamp?signature=stamp-fixture';
    final json = orderJson('o1', status: 'preparing')
      ..['freshness'] = {
        'orderId': 'o1',
        'slaughteredAt': '2026-12-03T10:00:00Z',
        'mediaIds': ['photo', 'video', 'unavailable'],
        'media': [
          {'id': 'photo', 'url': photo, 'contentType': 'image/jpeg'},
          {'id': 'video', 'url': video, 'contentType': 'video/mp4'},
        ],
        'vetName': 'Dr. Salem',
        'vetStampMediaId': 'stamp',
        'vetStampUrl': stamp,
      };
    final http = FakeHttp((_) => json);
    final result = await repository(http).detail('o1');
    final freshness = result.freshness!;
    expect(freshness.slaughteredAt, at);
    expect(freshness.vetName, 'Dr. Salem');
    expect(freshness.vetStampUrl, Uri.parse(stamp));
    expect(freshness.media.map((asset) => asset.url), [Uri.parse(photo), Uri.parse(video)]);
    expect(freshness.media.map((asset) => asset.isVideo), [false, true]);
    expect(result.tracking, isNull);
    expect(http.requests.single.path, '/v1/customer/orders/o1');
  });

  testWidgets('real customer HTTP detail renders payment-expired cancellation without inventing a reason', (
    tester,
  ) async {
    final http = FakeHttp(
      (_) => orderJson(
        'o1',
        status: 'cancelled',
        history: [
          {'from': null, 'to': 'pending_payment', 'actorType': 'system', 'note': null, 'at': '2026-12-03T09:45:00Z'},
          {
            'from': 'pending_payment',
            'to': 'cancelled',
            'actorType': 'system',
            'note': null,
            'at': '2026-12-03T10:00:00Z',
          },
        ],
      ),
    );
    await screen(
      tester,
      const OrderDetailScreen(id: 'o1'),
      overrides: [
        ordersRepositoryProvider.overrideWithValue(repository(http)),
        orderRealtimeProvider.overrideWithValue(null),
      ],
    );
    await until(tester, () => http.requests.isNotEmpty && find.byType(JStatusTimeline).evaluate().isNotEmpty);
    expect(find.text('شهادة الطزاجة'), findsNothing);
    expect(find.byType(TrackingCard), findsOneWidget);
    expect(find.text('تتبع الشحنة'), findsNothing);
    final timeline = tester.widget<JStatusTimeline>(find.byType(JStatusTimeline));
    expect(timeline.completeLast, isFalse);
    expect(timeline.stage, 2);
    expect(timeline.steps.map((s) => s.title), ['بانتظار الدفع', 'ملغي']);
    expect(timeline.steps.every((s) => s.time != null), isTrue);
  });

  testWidgets('HTTP error retries and waits for the actual response', (tester) async {
    var fail = true;
    final http = FakeHttp((_) => fail ? apiError(500, 'INTERNAL_ERROR') : orderJson('o1', status: 'confirmed'));
    await screen(
      tester,
      const OrderDetailScreen(id: 'o1'),
      overrides: [
        ordersRepositoryProvider.overrideWithValue(repository(http)),
        orderRealtimeProvider.overrideWithValue(null),
      ],
    );
    await until(tester, () => find.text('إعادة المحاولة').evaluate().isNotEmpty);
    fail = false;
    await tap(tester, find.text('إعادة المحاولة'));
    await until(tester, () => http.requests.length == 2 && find.byType(JStatusTimeline).evaluate().isNotEmpty);
    expect(http.requests, hasLength(2));
  });

  testWidgets('loading keeps skeletons until the detail arrives', (tester) async {
    final pending = Completer<OrderDetail>();
    await screen(
      tester,
      const OrderDetailScreen(id: 'o1'),
      overrides: [
        orderDetailProvider('o1').overrideWith((ref) => pending.future),
        orderRealtimeProvider.overrideWithValue(null),
      ],
    );
    expect(find.byType(JSkeletonRow), findsNWidgets(3));
    pending.complete(detail('ready'));
    await until(tester, () => find.byType(JStatusTimeline).evaluate().isNotEmpty);
    expect(find.byType(JSkeletonRow), findsNothing);
  });

  testWidgets('courier card only from picked up and opens call and in-app tracking port', (tester) async {
    final opened = <Uri>[];
    final info = OrderTracking(
      courierName: 'أحمد',
      courierPhone: '+966500000001',
      trackingUrl: Uri.parse('https://delivery.test/track/1'),
    );
    Future<bool> open(Uri uri) async {
      opened.add(uri);
      return true;
    }

    await screen(
      tester,
      Scaffold(
        body: TrackingCard(detail: detail('confirmed', tracking: info)),
      ),
    );
    expect(find.text('أحمد'), findsNothing);
    await screen(
      tester,
      Scaffold(
        body: TrackingCard(detail: detail('picked_up', tracking: info)),
      ),
      overrides: [
        urlLauncherProvider.overrideWithValue(open),
        trackingLinkProvider.overrideWithValue(open),
      ],
    );
    await tap(tester, find.text('اتصل بالمندوب'));
    await tap(tester, find.text('تتبع الشحنة'));
    expect(opened.map((u) => u.scheme), ['tel', 'https']);
  });

  testWidgets('unsafe tracking URL is hidden and launcher failure has feedback', (tester) async {
    final info = OrderTracking(
      courierName: 'Ahmed',
      courierPhone: '+966500000001',
      trackingUrl: Uri.parse('javascript:alert(1)'),
    );
    await screen(
      tester,
      Scaffold(
        body: TrackingCard(detail: detail('out_for_delivery', tracking: info)),
      ),
      lang: 'en',
      overrides: [
        urlLauncherProvider.overrideWithValue((_) async => false),
      ],
    );
    expect(find.text('Track shipment'), findsNothing);
    await tap(tester, find.text('Call courier'));
    expect(find.text('Could not open the link. Try again.'), findsOneWidget);
  });

  testWidgets('nullable freshness is hidden; populated AR record embeds video', (tester) async {
    await screen(tester, const Scaffold(body: FreshnessCard(record: null)));
    expect(find.text('شهادة الطزاجة'), findsNothing);
    final uri = Uri.parse('https://media.test/slaughter.mp4');
    final record = FreshnessRecord(
      slaughteredAt: at,
      vetName: 'د. سالم',
      media: [FreshnessAsset(url: uri, isVideo: true)],
    );
    await screen(
      tester,
      Scaffold(body: FreshnessCard(record: record)),
      overrides: [
        inlineFreshnessVideoProvider.overrideWithValue((uri) => Text('inline:$uri')),
      ],
    );
    expect(find.text('شهادة الطزاجة'), findsOneWidget);
    expect(find.textContaining('د. سالم'), findsOneWidget);
    expect(find.text('inline:$uri'), findsOneWidget);
    expect(Directionality.of(tester.element(find.text('شهادة الطزاجة'))), TextDirection.rtl);
  });

  testWidgets('photo load failure still allows opening and closing the zoom viewer', (tester) async {
    final record = FreshnessRecord(
      slaughteredAt: at,
      media: [FreshnessAsset(url: Uri.parse('https://media.test/photo.jpg'))],
    );
    await screen(
      tester,
      Scaffold(body: FreshnessCard(record: record)),
      lang: 'en',
    );
    await until(tester, () => find.text('Could not display this media.').evaluate().isNotEmpty);
    await tap(tester, find.byType(InkWell).first);
    expect(find.byType(InteractiveViewer), findsOneWidget);
    await tap(tester, find.text('Close'));
    expect(find.byType(InteractiveViewer), findsNothing);
  });

  testWidgets('unavailable video platform shows media error and supports retry', (tester) async {
    await screen(
      tester,
      Scaffold(body: InlineFreshnessVideo(uri: Uri.parse('https://media.test/video.mp4'))),
      lang: 'en',
    );
    expect(find.text('Could not display this media.'), findsOneWidget);
    await tap(tester, find.text('Try again'));
    expect(find.text('Could not display this media.'), findsOneWidget);
  });

  testWidgets('English freshness formats slaughter time and vet', (tester) async {
    await screen(
      tester,
      Scaffold(
        body: FreshnessCard(
          record: FreshnessRecord(slaughteredAt: at, vetName: 'Dr Salem'),
        ),
      ),
      lang: 'en',
    );
    expect(find.text('Freshness certificate'), findsOneWidget);
    expect(find.textContaining('1:00 PM'), findsOneWidget);
    expect(find.text('Veterinarian: Dr Salem'), findsOneWidget);
  });
}
