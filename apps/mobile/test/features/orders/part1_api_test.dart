import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazla_api/jazla_api.dart' show JazlaApi;
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/checkout/data/api_order_repository.dart';
import 'package:jazlah/features/complaints/data/complaints_repository.dart';
import 'package:jazlah/features/complaints/domain/complaint.dart';
import 'package:jazlah/features/orders/data/cancellation_repository.dart';
import 'package:jazlah/features/payment/domain/payment_method.dart';

import '../../helpers/fake_api.dart';

// The Part 1 contract (#516) on the typed client: cancelling, complaints and the courier.

JazlaApi api(FakeHttp http) => JazlaApi(dio: Dio(BaseOptions(baseUrl: 'https://api.test'))..httpClientAdapter = http);

Map<String, Object?> complaintJson(String id, {String status = 'resolved'}) => {
  'id': id,
  'number': 'C-2031',
  'orderId': 'o1',
  'orderNumber': '10421',
  'type': 'missing_items',
  'description': 'نقص صنف',
  'photoUrls': ['https://media.test/c1.jpg'],
  'status': status,
  'adminReply': 'أعدنا قيمة الصنف إلى محفظتك.',
  'refundHalalas': 4500,
  'refundDestination': 'wallet',
  'createdAt': '2026-12-10T09:00:00Z',
  'resolvedAt': null,
};

void main() {
  test('order detail: canCancel, canComplain and the courier come from the API', () async {
    final json = orderJson('o1', status: 'out_for_delivery')
      ..['canCancel'] = true
      ..['canComplain'] = true
      ..['courier'] = {'name': 'سعد', 'phone': '+966500000009'};
    final d = await ApiOrderRepository(api(FakeHttp((_) => json))).detail('o1');
    expect(d.canCancel, isTrue);
    expect(d.canComplain, isTrue);
    expect(d.tracking?.courierName, 'سعد');
    expect(d.tracking?.courierPhone, '+966500000009');
  });

  test('cancel: the quote, then the request with its reason, refund destination and key', () async {
    final http = FakeHttp(
      (r) => r.path.endsWith('/cancellation-quote')
          ? {
              'itemsHalalas': 40000,
              'deliveryFeeHalalas': 2500,
              'cancellationFeeHalalas': 0,
              'refundHalalas': 42500,
              'originalAllowed': true,
              'cardLast4': '4242',
            }
          : orderJson('o1', status: 'cancelled'),
    );
    final repo = ApiOrderRepository(api(http));
    final q = await repo.quote('o1');
    expect(
      (q.items, q.delivery, q.fee, q.refund, q.originalAllowed, q.cardLast4),
      (40000, 2500, 0, 42500, true, '4242'),
    );

    await repo.cancel('o1', reason: CancelReason.betterPrice, to: RefundDestination.original, idempotencyKey: 'k1');
    final post = http.to('/v1/customer/orders/o1/cancel').single;
    expect(jsonBody(post), {'reason': 'better_price', 'refundTo': 'card'});
    expect(post.headers['Idempotency-Key'], 'k1');

    await repo.cancel('o1', reason: CancelReason.other, to: RefundDestination.wallet, note: 'غيّرت رأيي');
    expect(jsonBody(http.to('/v1/customer/orders/o1/cancel').last), {
      'reason': 'other',
      'refundTo': 'wallet',
      'note': 'غيّرت رأيي',
    });
  });

  test('cancel: a route not built yet is NOT_IMPLEMENTED', () async {
    final repo = ApiOrderRepository(api(FakeHttp((_) => notImplemented('CAN-API-1'))));
    await expectLater(repo.quote('o1'), throwsA(isA<ApiError>().having((e) => e.code, 'code', 'NOT_IMPLEMENTED')));
  });

  test('complaints: list, one, and filing one', () async {
    final http = FakeHttp(
      (r) => switch (r.path) {
        '/v1/customer/complaints' => {
          'items': [complaintJson('c1')],
          'nextCursor': null,
        },
        '/v1/customer/complaints/c1' => complaintJson('c1'),
        '/v1/customer/orders/o1/complaints' => HttpAnswer(201, complaintJson('c2', status: 'open')),
        _ => null,
      },
    );
    final repo = ApiComplaintsRepository(api(http));

    final c = (await repo.list()).single;
    expect(c.type, ComplaintType.missing);
    expect(c.status, ComplaintStatus.resolved);
    expect(c.photos, ['https://media.test/c1.jpg']);
    expect(c.resolution, 'أعدنا قيمة الصنف إلى محفظتك.');
    expect(c.refundHalalas, 4500);
    expect((await repo.get('c1')).number, 'C-2031');

    final filed = await repo.create(
      orderId: 'o1',
      type: ComplaintType.quality,
      description: ' اللحم غير طازج ',
      photos: const ['/tmp/a.jpg'],
      idempotencyKey: 'k2',
    );
    expect(filed.status, ComplaintStatus.open);
    final post = http.to('/v1/customer/orders/o1/complaints').single;
    // Photos wait for the `complaint.photo` upload purpose.
    expect(jsonBody(post), {'type': 'product_quality', 'description': 'اللحم غير طازج', 'mediaIds': <Object?>[]});
    expect(post.headers['Idempotency-Key'], 'k2');
  });

  test('placing with points sends pointsToRedeem and maps the points discount (#524)', () async {
    final http = FakeHttp(
      (_) => HttpAnswer(201, {
        'order': orderJson('o1')..['pointsDiscountHalalas'] = 2000,
        'payment': paymentJson('p1'),
      }),
    );
    final repo = ApiOrderRepository(api(http));
    final placed = await repo.place(idempotencyKey: 'k3', paymentMethod: PaymentMethodCode.mada, pointsToRedeem: 2000);
    expect(jsonBody(http.to('/v1/customer/orders').single)['pointsToRedeem'], 2000);
    expect(placed.order.pointsDiscount, 2000);

    await repo.place(idempotencyKey: 'k4', paymentMethod: PaymentMethodCode.mada);
    expect(
      jsonBody(http.to('/v1/customer/orders').last).containsKey('pointsToRedeem'),
      isFalse,
      reason: 'none: left out',
    );
  });
}
