import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/visits/data/visits_repository.dart';
import 'package:jazlah/features/visits/domain/visit.dart';

// Sunday 2027-01-03 10:00 Riyadh. Day 0 has 16:00 only, the 5th is full (offset 2), the 8th closed (offset 5).
final DateTime _now = DateTime.utc(2027, 1, 3, 7);
const String _platform = MockVisitsRepository.platformId;
const String _partner = MockVisitsRepository.partnerId;

TypeMatcher<ApiError> _code(String code) => isA<ApiError>().having((e) => e.code, 'code', code);

void main() {
  late MockVisitsRepository repo;
  var keys = 0;

  setUp(() => repo = MockVisitsRepository(now: () => _now, delay: Duration.zero));

  Future<VisitPayResult> book(
    String vendorId, {
    String date = '2027-01-07',
    String start = '16:00',
    int visitors = 2,
    String? method,
    String? key,
  }) => repo.book(
    vendorId: vendorId,
    date: date,
    start: start,
    visitors: visitors,
    method: method,
    idempotencyKey: key ?? 'k-${keys++}',
  );

  test('the slots: today after now + 60 min only, a full day, a closed day', () async {
    final s = await repo.slots(_platform);
    expect(s.days, hasLength(14));
    expect(s.days.first.date, '2027-01-03');
    expect(s.days.first.slots.map((x) => x.start), ['16:00']);
    expect(s.days[2].full, isTrue);
    expect(s.days[2].slots.map((x) => (x.capacity, x.remaining)), everyElement((20, 0)));
    expect(s.days[5].closed, isTrue);
    expect(s.maxVisitorsPerBooking, MockVisitsRepository.maxVisitors);
  });

  test('a free visit is booked with no payment', () async {
    final r = await book(_partner);
    expect(r.booking.status, VisitStatus.booked);
    expect(r.next, isNull);
    expect(r.booking.feeHalalas, 0);
    expect(r.booking.number, 'VS-4821');
  });

  test('the wallet books at once and takes the fee', () async {
    final r = await book(_platform, method: PaymentMethodCode.wallet);
    expect(r.booking.status, VisitStatus.booked);
    expect(r.booking.paidWith, PaymentMethodCode.wallet);
    expect(r.next, isNull);
    expect(repo.walletBalance, 20000 - 5000);
  });

  test('WALLET_INSUFFICIENT below the fee', () async {
    repo.walletBalance = 4000;
    await expectLater(book(_platform, method: PaymentMethodCode.wallet), throwsA(_code('WALLET_INSUFFICIENT')));
    expect(repo.walletBalance, 4000);
  });

  test('Apple Pay is refused: PAYMENT_METHOD_NOT_AVAILABLE', () async {
    await expectLater(
      book(_platform, method: PaymentMethodCode.applePay),
      throwsA(_code('PAYMENT_METHOD_NOT_AVAILABLE')),
    );
    expect((await repo.mine(VisitsWhen.upcoming)).items, isEmpty);
  });

  test('a card with a hosted page: pending_payment with the next action, then the webhook books it', () async {
    repo = MockVisitsRepository(now: () => _now, delay: Duration.zero, redirectPayments: true);
    final r = await book(_platform, method: PaymentMethodCode.card);
    expect(r.booking.status, VisitStatus.pendingPayment);
    expect(r.next?.redirectUrl, isNotNull);
    expect(r.booking.allowedActions, {VisitAction.pay, VisitAction.cancel});
    expect(r.booking.paymentExpiresAt, _now.add(const Duration(minutes: 15)));

    repo.settle(r.booking.id);
    final b = await repo.booking(r.booking.id);
    expect(b.status, VisitStatus.booked);
    expect(b.paidWith, PaymentMethodCode.card);
    expect(b.payment, isNull);
  });

  test('the same idempotency key replays the booking', () async {
    final a = await book(_partner, key: 'same');
    final b = await book(_partner, key: 'same');
    expect(b.booking.id, a.booking.id);
    expect((await repo.mine(VisitsWhen.upcoming)).items, hasLength(1));
  });

  test('VISIT_ALREADY_BOOKED with the active booking id', () async {
    final a = await book(_partner);
    await expectLater(
      book(_partner),
      throwsA(_code('VISIT_ALREADY_BOOKED').having((e) => e.details, 'details', {'bookingId': a.booking.id})),
    );
  });

  test('SLOT_FULL when the visitors exceed what is left', () async {
    // Past visits keep their seats (completed, no_show), so the slot fills: 20 − 18 = 2 left.
    final a = await book(_partner, visitors: 10);
    repo.setStatus(a.booking.id, VisitStatus.completed);
    final b = await book(_partner, visitors: 8);
    repo.setStatus(b.booking.id, VisitStatus.noShow);
    await expectLater(
      book(_partner, visitors: 3),
      throwsA(_code('SLOT_FULL').having((e) => (e.details as Map?)?['remaining'], 'remaining', 2)),
    );
    expect((await book(_partner)).booking.status, VisitStatus.booked);
  });

  test('VISIT_VISITORS_LIMIT outside 1…max', () async {
    await expectLater(book(_partner, visitors: 11), throwsA(_code('VISIT_VISITORS_LIMIT')));
    await expectLater(book(_partner, visitors: 0), throwsA(_code('VISIT_VISITORS_LIMIT')));
  });

  test('a closed day: VISIT_SLOT_NOT_AVAILABLE, reason closed', () async {
    await expectLater(
      book(_partner, date: '2027-01-08'),
      throwsA(_code('VISIT_SLOT_NOT_AVAILABLE').having((e) => (e.details as Map?)?['reason'], 'reason', 'closed')),
    );
  });

  group('cancel', () {
    test('24 h or more before, by card: the whole fee, refund pending', () async {
      final r = await book(_platform, method: PaymentMethodCode.card);
      final b = await repo.cancel(r.booking.id);
      expect(b.status, VisitStatus.cancelled);
      expect(b.cancelledBy, 'customer');
      expect(b.refundHalalas, 5000);
      expect(b.refundStatus, 'pending');
    });

    test('24 h or more before, by wallet: refunded, the balance back', () async {
      final r = await book(_platform, method: PaymentMethodCode.wallet);
      final b = await repo.cancel(r.booking.id);
      expect(b.refundHalalas, 5000);
      expect(b.refundStatus, 'refunded');
      expect(repo.walletBalance, 20000);
    });

    test('less than 24 h before: no refund', () async {
      final r = await book(_platform, date: '2027-01-03', method: PaymentMethodCode.card);
      final b = await repo.cancel(r.booking.id);
      expect(b.status, VisitStatus.cancelled);
      expect(b.refundHalalas, 0);
      expect(b.refundStatus, isNull);
    });

    test('a repeat answers the same booking and refunds nothing more', () async {
      final r = await book(_platform, method: PaymentMethodCode.wallet);
      final first = await repo.cancel(r.booking.id);
      final again = await repo.cancel(r.booking.id);
      expect(again.id, first.id);
      expect(again.status, VisitStatus.cancelled);
      expect(again.refundHalalas, 5000);
      expect(repo.walletBalance, 20000);
    });
  });

  test('another method while an attempt is open: PAYMENT_IN_PROGRESS; the same one replays it', () async {
    repo = MockVisitsRepository(now: () => _now, delay: Duration.zero, redirectPayments: true);
    final r = await book(_platform, method: PaymentMethodCode.card);
    await expectLater(
      repo.pay(r.booking.id, method: PaymentMethodCode.wallet, idempotencyKey: 'p-1'),
      throwsA(_code('PAYMENT_IN_PROGRESS')),
    );
    final again = await repo.pay(r.booking.id, method: PaymentMethodCode.card, idempotencyKey: 'p-2');
    expect(again.next?.paymentId, r.next?.paymentId);
    expect(repo.walletBalance, 20000);
  });

  test('mine: upcoming soonest first, past newest first', () async {
    final later = await book(_partner, date: '2027-01-10');
    final sooner = await book(_partner, date: '2027-01-04', start: '08:00');
    final gone1 = await book(_partner, date: '2027-01-06');
    final gone2 = await book(_partner, date: '2027-01-09');
    await repo.cancel(gone1.booking.id);
    await repo.cancel(gone2.booking.id);
    expect((await repo.mine(VisitsWhen.upcoming)).items.map((b) => b.id), [sooner.booking.id, later.booking.id]);
    expect((await repo.mine(VisitsWhen.past)).items.map((b) => b.id), [gone2.booking.id, gone1.booking.id]);
  });

  test('feeCreditHalalas: only checked in or completed, paid, and allowed', () async {
    final paid = await book(_platform, method: PaymentMethodCode.card);
    final id = paid.booking.id;
    expect(paid.booking.feeCreditHalalas, 0); // booked
    repo.setStatus(id, VisitStatus.checkedIn);
    expect((await repo.booking(id)).feeCreditHalalas, 5000);
    repo.setStatus(id, VisitStatus.completed);
    expect((await repo.booking(id)).feeCreditHalalas, 5000);
    repo.setStatus(id, VisitStatus.noShow);
    expect((await repo.booking(id)).feeCreditHalalas, 0);

    // Not allowed (the partner farm), and not paid (a hosted page never captured).
    final free = await book(_partner);
    repo.setStatus(free.booking.id, VisitStatus.completed);
    expect((await repo.booking(free.booking.id)).feeCreditHalalas, 0);

    final redirect = MockVisitsRepository(now: () => _now, delay: Duration.zero, redirectPayments: true);
    final open = await redirect.book(
      vendorId: _platform,
      date: '2027-01-07',
      start: '16:00',
      visitors: 1,
      method: PaymentMethodCode.card,
      idempotencyKey: 'r-1',
    );
    redirect.setStatus(open.booking.id, VisitStatus.checkedIn);
    expect((await redirect.booking(open.booking.id)).feeCreditHalalas, 0);
  });
}
