import 'dart:convert';

import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazla_api/jazla_api.dart' show JazlaApi;
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/animals/data/animals_repository.dart';
import 'package:jazlah/features/animals/domain/animal.dart';
import 'package:jazlah/features/product/domain/product.dart' show Fulfilment;

import '../../helpers/fake_api.dart';

/// VIS-MOB-1 #169 part B on the generated client (#167): paths, headers and bodies, the contract JSON (animals.md §3.1,
/// §4) mapped into the domain, and an error code.
const _id = '3f6d1c2a-9b1e-4c3e-a7c0-1e2f3a4b5c6d';
const _address = 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d';
const _cut = '1b2c3d4e-5f6a-4b7c-8d9e-0f1a2b3c4d5e';
const _item = '4d5e6f7a-8b9c-4d0e-9f1a-2b3c4d5e6f7a';
const _occasion = '6e5d4c3b-2a1f-4e0d-9c8b-7a6f5e4d3c2b';
const _path = '/v1/customer/animals/$_id';

Map<String, Object?> _methods(int total) => {
  'items': [
    {'method': 'mada', 'isAvailable': true, 'reason': null},
    {'method': 'wallet', 'isAvailable': false, 'reason': 'INSUFFICIENT_BALANCE'},
  ],
  'walletBalanceHalalas': 12000,
  'totalHalalas': total,
};

Map<String, Object?> _animal({String status = 'reserved'}) => {
  'id': _id,
  'number': 'AN-000123',
  'status': status,
  'bookingId': '8a1b2c3d-0000-4e5f-8a9b-0c1d2e3f4a5b',
  'vendor': {'id': _cut, 'nameAr': 'مزرعة الخير', 'nameEn': 'Al Khair Farm', 'isPlatform': true},
  'product': {'id': _item, 'nameAr': 'نعيمي', 'nameEn': 'Naimi', 'imageUrl': null},
  'size': {'id': _item, 'nameAr': 'جذع', 'nameEn': 'Jadha'},
  'tagNumber': 'SA-4471',
  'weightKg': 38.5,
  'ageMonths': 14,
  'photo': {'id': _item, 'url': 'https://storage.test/animal.webp'},
  'agreedPriceHalalas': 210000,
  'depositHalalas': 50000,
  'visitFeeCreditHalalas': 5000,
  'remainingBeforeFeesHalalas': 155000,
  'depositDueAt': '2026-12-30T09:00:00.000Z',
  'depositPayment': null,
  'depositPaidWith': null,
  'paymentPending': false,
  'refundStatus': null,
  'paymentMethods': status == 'reserved' ? _methods(50000) : null,
  'order': null,
  'occasionRequestId': null,
  'cancelReason': null,
  'cancelNote': null,
  'allowedActions': status == 'reserved' ? ['pay_deposit', 'cancel'] : ['schedule', 'link_occasion', 'cancel'],
  'registeredAt': '2026-12-28T09:00:00.000Z',
  'depositPaidAt': status == 'reserved' ? null : '2026-12-28T10:06:12.000Z',
  'scheduledAt': null,
  'slaughteredAt': null,
  'cancelledAt': null,
  'updatedAt': '2026-12-28T10:06:12.000Z',
};

void main() {
  (ApiAnimalsRepository, FakeHttp) make(Object? Function(RequestOptions) answer) {
    final http = FakeHttp(answer);
    return (ApiAnimalsRepository(JazlaApi(dio: Dio()..httpClientAdapter = http)), http);
  }

  Map<String, dynamic> body(FakeHttp http) => (jsonDecode(http.requests.last.data as String) as Map).cast();

  test('the list and one animal map every field the screens use', () async {
    final (repo, http) = make(
      (r) => r.path == _path
          ? _animal()
          : {
              'items': [_animal()],
              'nextCursor': 'n1',
            },
    );
    final page = await repo.list(cursor: 'c1');
    expect(page.nextCursor, 'n1');
    expect(http.requests.single.uri.queryParameters['cursor'], 'c1');
    final a = await repo.get(_id);
    expect(page.items.single.id, a.id);
    expect((a.status, a.name.ar, a.vendorName.en), (AnimalStatus.reserved, 'نعيمي', 'Al Khair Farm'));
    expect((a.tagNumber, a.weightKg, a.ageMonths), ('SA-4471', 38.5, 14));
    expect(a.imageUrl, 'https://storage.test/animal.webp');
    expect((a.agreedPrice, a.deposit, a.credit, a.remaining), (210000, 50000, 5000, 155000));
    expect(a.depositDueAt, DateTime.utc(2026, 12, 30, 9));
    expect(a.actions, {AnimalAction.payDeposit, AnimalAction.cancel});
    expect(a.depositMethods!.options.map((m) => (m.method, m.available)), [('mada', true), ('wallet', false)]);
  });

  test('pay the deposit: the key, the body and the page to open', () async {
    final (repo, http) = make(
      (_) => {
        'animal': {..._animal(), 'paymentPending': true},
        'payment': {
          'id': _item,
          'orderId': null,
          'method': 'mada',
          'status': 'initiated',
          'provider': 'fake',
          'amountHalalas': 50000,
          'refundedHalalas': 0,
          'failureReason': null,
          'nextAction': {'type': 'redirect', 'redirectUrl': 'https://pay.test/1', 'returnUrl': 'https://api.test/r'},
          'createdAt': '2026-12-28T10:00:00.000Z',
          'updatedAt': '2026-12-28T10:00:00.000Z',
        },
      },
    );
    final r = await repo.payDeposit(_id, method: 'mada', idempotencyKey: 'k1', locale: 'ar');
    expect(http.requests.single.path, '$_path/pay-deposit');
    expect(http.requests.single.headers['Idempotency-Key'], 'k1');
    expect(body(http), {'method': 'mada', 'channel': 'app', 'locale': 'ar'});
    expect(r.animal.paymentPending, isTrue);
    expect((r.next!.redirectUrl, r.next!.amount), ('https://pay.test/1', 50000));
  });

  test('a wallet deposit has no payment and is paid at once', () async {
    final (repo, _) = make((_) => {'animal': _animal(status: 'deposit_paid'), 'payment': null});
    final r = await repo.payDeposit(_id, method: 'wallet', idempotencyKey: 'k1', locale: 'ar');
    expect((r.animal.status, r.next), (AnimalStatus.depositPaid, null));
  });

  test('the options', () async {
    final (repo, _) = make(
      (_) => {
        'cuttingStyles': [
          {'id': _cut, 'nameAr': 'مفطّح', 'nameEn': 'Mafatah', 'isDefault': true},
        ],
        'packagings': [
          {'packaging': 'vacuum', 'nameAr': 'تفريغ هواء', 'nameEn': 'Vacuum', 'priceHalalas': 1500, 'isDefault': false},
        ],
        'exclusionItems': [
          {'id': _item, 'nameAr': 'بدون رأس', 'nameEn': 'No head'},
        ],
        'fulfilmentMethods': ['pickup', 'delivery'],
        'pickupPoint': null,
      },
    );
    final o = await repo.options(_id);
    expect((o.defaultCutId, o.defaultPackaging, o.packagings.single.extraHalalas), (_cut, null, 1500));
    expect(o.methods, [Fulfilment.delivery, Fulfilment.pickup]);
  });

  test('days ask for the method and the address', () async {
    final (repo, http) = make((_) => {'items': <Object>[]});
    await repo.days(_id, method: Fulfilment.delivery, addressId: _address);
    expect(http.requests.single.uri.queryParameters, {'method': 'delivery', 'deliveryAddressId': _address});
  });

  test('the quote: the body for delivery and for pickup, and the amounts', () async {
    Object? answer(RequestOptions _) => {
      'agreedPriceHalalas': 210000,
      'packagingHalalas': 1500,
      'deliveryFeeHalalas': 2500,
      'depositHalalas': 50000,
      'visitFeeCreditHalalas': 5000,
      'totalHalalas': 159000,
      'vatHalalas': 27913,
      'isAvailable': false,
      'reason': 'FULL',
      'paymentMethods': _methods(159000),
    };
    final (repo, http) = make(answer);
    final q = await repo.quote(
      _id,
      const AnimalSchedule(
        method: Fulfilment.delivery,
        date: '2027-01-04',
        addressId: _address,
        cutId: _cut,
        packaging: 'vacuum',
        exclusionIds: [_item],
      ),
    );
    expect((q.total, q.vat, q.available, q.reason), (159000, 27913, false, 'FULL'));
    expect(body(http)['fulfilment'], {'method': 'delivery', 'addressId': _address, 'date': '2027-01-04'});
    expect((body(http)['cuttingStyleId'], body(http)['packaging']), (_cut, 'vacuum'));
    expect(body(http)['exclusionItemIds'], [_item]);
    final (pickup, pickupHttp) = make(answer);
    await pickup.quote(_id, const AnimalSchedule(method: Fulfilment.pickup, date: '2027-01-04'));
    expect(body(pickupHttp)['fulfilment'], {'method': 'pickup', 'date': '2027-01-04'});
  });

  test('schedule sends the key and the wallet part only beside another method', () async {
    for (final (method, wallet, sent) in [('mada', 12000, 12000), ('mada', 0, null), ('wallet', 12000, null)]) {
      final (repo, http) = make((_) => apiError(409, 'DAY_FULL'));
      await expectLater(
        repo.schedule(
          _id,
          const AnimalSchedule(method: Fulfilment.pickup, date: '2027-01-04', notes: 'بدون رأس'),
          paymentMethod: method,
          walletAmount: wallet,
          idempotencyKey: 'k2',
          locale: 'en',
        ),
        throwsA(isA<ApiError>().having((e) => e.code, 'code', 'DAY_FULL')),
      );
      expect(http.requests.single.path, '$_path/schedule');
      expect(http.requests.single.headers['Idempotency-Key'], 'k2');
      expect((body(http)['paymentMethod'], body(http)['walletAmountHalalas']), (method, sent));
      expect((body(http)['notes'], body(http)['locale'], body(http)['channel']), ('بدون رأس', 'en', 'app'));
    }
  });

  test('cancel and link', () async {
    final (repo, http) = make((_) => _animal(status: 'deposit_paid'));
    await repo.cancel(_id);
    await repo.linkOccasion(_id, _occasion);
    expect(http.requests.map((r) => r.path), ['$_path/cancel', '$_path/link-occasion']);
    expect(body(http)['occasionRequestId'], _occasion);
  });
}
