import 'package:flutter_test/flutter_test.dart';
import 'package:jazla_api/jazla_api.dart';
import 'package:jazlah/features/animals/domain/animal.dart' show AnimalStatus;
import 'package:jazlah/features/visits/data/api_visits_repository.dart';
import 'package:jazlah/features/visits/domain/visit.dart';

/// visits.md §3.4: the contract's customer booking JSON, read through the generated client.
void main() {
  Map<String, Object?> booking({String status = 'booked', Map<String, Object?>? farm, Object? payment}) => {
    'id': '0b8f3d6c-2a4e-4f1b-8c9d-7e6f5a4b3c21',
    'number': 'VS-4821',
    'status': status,
    'vendor': {
      'id': '6f1c2a8e-4b1d-4c3e-9a77-1d2e3f405060',
      'name': {'ar': 'جزلة', 'en': 'Jazlah'},
      'logoUrl': null,
      'isPlatform': true,
    },
    'farm': farm,
    'date': '2027-01-07',
    'start': '16:00',
    'end': '19:00',
    'startsAt': '2027-01-07T13:00:00.000Z',
    'endsAt': '2027-01-07T16:00:00.000Z',
    'visitors': 3,
    'feeHalalas': 5000,
    'feeCreditAvailable': true,
    'feeCreditHalalas': 0,
    'paidWith': status == 'booked' ? 'card' : null,
    'feePaidAt': null,
    'payment': payment,
    'paymentExpiresAt': null,
    'freeCancelUntil': '2027-01-06T13:00:00.000Z',
    'cancelledBy': null,
    'cancelReason': null,
    'refundHalalas': null,
    'refundStatus': null,
    'bookedAt': null,
    'checkedInAt': null,
    'completedAt': null,
    'cancelledAt': null,
    'noShowAt': null,
    'createdAt': '2027-01-02T10:00:05.000Z',
    'allowedActions': status == 'booked' ? ['cancel'] : ['pay', 'cancel'],
  };

  test('a booked visit with its farm, instructions and phone', () {
    final b = visitBookingFrom(
      VisitBookingResponseDto.fromJson(
        booking(
          farm: {
            'latitude': 24.7136,
            'longitude': 46.6753,
            'address': 'مزرعة الخير',
            'instructions': {'ar': 'البوابة الخضراء', 'en': null},
            'phone': '+966501112233',
            'directionsUrl': 'https://www.google.com/maps/dir/?api=1&destination=24.7136,46.6753',
          },
        ),
      ),
    );
    expect(b.number, 'VS-4821');
    expect(b.status, VisitStatus.booked);
    expect(b.date, '2027-01-07');
    expect(b.visitors, 3);
    expect(b.paidWith, 'card');
    expect(b.allowedActions, {VisitAction.cancel});
    expect(b.farm!.point.latitude, 24.7136);
    expect(b.farm!.phone, '+966501112233');
    // One language: shown in both.
    expect(b.farm!.instructions!.en, 'البوابة الخضراء');
    expect(b.payment, isNull);
  });

  test('the animals of the visit; none on a list row (animals.md §4.5)', () {
    final b = visitBookingFrom(
      VisitBookingResponseDto.fromJson({
        ...booking(),
        'animals': [
          {
            'id': 'a1',
            'number': 'AN-000123',
            'status': 'deposit_paid',
            'tagNumber': 'SA-4471',
            'agreedPriceHalalas': 1,
          },
          {'id': 'a2', 'number': 'AN-000124', 'status': 'new_one', 'tagNumber': 'SA-4472', 'agreedPriceHalalas': 2},
        ],
      }),
    );
    expect(b.animals, [
      (
        id: 'a1',
        number: 'AN-000123',
        status: AnimalStatus.depositPaid,
        tagNumber: 'SA-4471',
        agreedPriceHalalas: 1,
      ),
      (id: 'a2', number: 'AN-000124', status: AnimalStatus.unknown, tagNumber: 'SA-4472', agreedPriceHalalas: 2),
    ]);
    expect(visitBookingFrom(VisitBookingResponseDto.fromJson(booking())).animals, isEmpty);
  });

  test('pending payment answers the hosted page; no farm stays null', () {
    final b = visitBookingFrom(
      VisitBookingResponseDto.fromJson(
        booking(
          status: 'pending_payment',
          payment: {
            'id': '9a1b2c3d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
            'method': 'card',
            'status': 'initiated',
            'amountHalalas': 5000,
            'nextAction': {
              'type': 'redirect',
              'redirectUrl': 'https://pay.example.test/s/1',
              'returnUrl': 'https://api.jazla-sa.com/v1/webhooks/payments/geidea/return/visit/0b8f',
            },
            'createdAt': '2027-01-02T10:00:05.000Z',
          },
        ),
      ),
    );
    expect(b.status, VisitStatus.pendingPayment);
    expect(b.farm, isNull);
    expect(b.payment!.redirectUrl, 'https://pay.example.test/s/1');
    expect(b.allowedActions, {VisitAction.pay, VisitAction.cancel});
  });
}
