import 'dart:convert';

import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/occasions/data/occasions_repository.dart';
import 'package:jazlah/features/occasions/domain/occasion.dart';

// Pasted from docs/contracts/v11-part3/occasions.md §5.1 (estimate) and §5.3 (Ex A after the deposit).
const _estimateJson = '''
{ "lines": [ { "id": null, "productId": "a1f0c2d4-5b6e-4f70-8a91-b2c3d4e5f607", "name": { "ar": "خروف نعيمي", "en": "Naemi lamb" },
    "imageUrl": "https://cdn.jazla-sa.com/p/naemi.jpg",
    "size": { "id": "5e1f2a3b-4c5d-4e6f-8091-a2b3c4d5e6f7", "approxWeightGrams": 18000, "tag": { "ar": "وسط", "en": "Medium" } },
    "cutting": { "id": "c7d8e9f0-1a2b-4c3d-8e4f-5a6b7c8d9e0f", "name": { "ar": "تقطيع ثلاجة", "en": "Fridge cut" } },
    "packaging": "vacuum", "exclusions": [], "cookDish": null,
    "quantity": 2, "estimateUnitPriceHalalas": 150000, "unitPriceHalalas": 150000,
    "cookExtraHalalas": 0, "totalHalalas": 300000 } ],
  "breakdown": [
    { "kind": "line", "label": { "ar": "2 × خروف نعيمي", "en": "2 × Naemi lamb" }, "amountHalalas": 300000 },
    { "kind": "delivery", "label": { "ar": "التوصيل", "en": "Delivery" }, "amountHalalas": 2500 },
    { "kind": "vat", "label": { "ar": "شامل ضريبة القيمة المضافة 15%", "en": "Includes 15% VAT" }, "amountHalalas": 39457 } ],
  "totalHalalas": 302500, "vatHalalas": 39457,
  "depositPct": 30, "depositHalalas": 90750, "balanceHalalas": 211750,
  "needsQuote": false, "reviewReason": null }
''';

const _detailJson = '''
{ "id": "0b6c5e1a-2f3d-4e5f-8a9b-1c2d3e4f5a6b", "number": "OC-1042", "status": "deposit_paid",
  "type": { "id": "5d0c9f2e-6a41-4c1b-9d43-0f6a2b1c8e10", "code": "aqiqah", "name": { "ar": "عقيقة", "en": "Aqiqah" } },
  "summary": { "ar": "2 × خروف نعيمي", "en": "2 × Naemi lamb" },
  "hostName": "أبو خالد", "guestCount": 60, "carcasses": 2,
  "eventDate": "2027-01-14", "window": { "start": "12:00", "end": "14:00" },
  "fulfilment": "delivery",
  "address": { "savedAddressId": "c3d1e2f3-0a4b-4c5d-9e6f-7a8b9c0d1e2f", "label": "البيت", "city": "الرياض", "district": "الياسمين",
               "text": "الرياض، الياسمين، شارع 12", "latitude": 24.82, "longitude": 46.64 },
  "pickupPoint": null, "locationNote": "استراحة الياسمين، البوابة الشرقية", "notes": null,
  "lines": [ { "id": "e1f20304-a5b6-4c7d-8e9f-0a1b2c3d4e5f", "productId": "a1f0c2d4-5b6e-4f70-8a91-b2c3d4e5f607", "name": { "ar": "خروف نعيمي", "en": "Naemi lamb" }, "imageUrl": "https://cdn.jazla-sa.com/p/naemi.jpg",
    "size": { "id": "5e1f2a3b-4c5d-4e6f-8091-a2b3c4d5e6f7", "approxWeightGrams": 18000, "tag": { "ar": "وسط", "en": "Medium" } },
    "cutting": { "id": "c7d8e9f0-1a2b-4c3d-8e4f-5a6b7c8d9e0f", "name": { "ar": "تقطيع ثلاجة", "en": "Fridge cut" } },
    "packaging": "vacuum", "exclusions": [], "cookDish": null,
    "quantity": 2, "estimateUnitPriceHalalas": 150000, "unitPriceHalalas": 150000,
    "cookExtraHalalas": 0, "totalHalalas": 300000 } ],
  "breakdown": [ { "kind": "line", "label": { "ar": "2 × خروف نعيمي", "en": "2 × Naemi lamb" }, "amountHalalas": 300000 },
                 { "kind": "delivery", "label": { "ar": "التوصيل", "en": "Delivery" }, "amountHalalas": 2500 },
                 { "kind": "vat", "label": { "ar": "شامل ضريبة القيمة المضافة 15%", "en": "Includes 15% VAT" }, "amountHalalas": 39457 } ],
  "estimateHalalas": 302500, "quotedHalalas": 302500, "totalHalalas": 302500, "vatHalalas": 39457,
  "reviewReason": null, "changeRequestNote": null,
  "quote": { "carcassUnitHalalas": null, "servicesHalalas": 0, "deliveryHalalas": 2500, "note": null,
             "quotedAt": "2027-01-04T09:00:00.000Z", "expiresAt": "2027-01-06T09:00:00.000Z" },
  "quoteExpiresAt": "2027-01-06T09:00:00.000Z",
  "depositPct": 30, "depositHalalas": 90750, "balanceHalalas": 211750,
  "balanceOpensAt": "2027-01-04T09:06:10.000Z", "balanceDueAt": "2027-01-12T21:00:00.000Z", "balanceMethod": null,
  "payments": [
    { "part": "deposit", "status": "paid", "amountHalalas": 90750, "refundedHalalas": 0, "method": "mada", "paidAt": "2027-01-04T09:06:10.000Z", "opensAt": null },
    { "part": "balance", "status": "due", "amountHalalas": 211750, "refundedHalalas": 0, "method": null, "paidAt": null, "opensAt": "2027-01-04T09:06:10.000Z" } ],
  "paymentMethods": ["mada", "card", "cod"],
  "refunds": [],
  "refundOnCancelHalalas": 90750,
  "allowedActions": ["pay_balance", "choose_cod_balance", "cancel"],
  "orderId": "7f1e2d3c-4b5a-4968-8776-655443322110", "orderNumber": "JZ-270104-0007",
  "cancelledBy": null, "cancelReason": null,
  "timeline": [
    { "kind": "created", "at": "2027-01-04T09:00:00.000Z", "actor": { "type": "customer", "name": "أبو خالد" }, "note": null },
    { "kind": "quoted", "at": "2027-01-04T09:00:00.000Z", "actor": { "type": "system", "name": null }, "note": null },
    { "kind": "accepted", "at": "2027-01-04T09:04:00.000Z", "actor": { "type": "customer", "name": "أبو خالد" }, "note": null },
    { "kind": "deposit_paid", "at": "2027-01-04T09:06:10.000Z", "actor": { "type": "system", "name": null }, "note": null } ],
  "createdAt": "2027-01-04T09:00:00.000Z", "updatedAt": "2027-01-04T09:06:10.000Z" }
''';

const String _naemi = MockOccasionsRepository.naemiId;
const _naemiSize = '5e1f2a3b-4c5d-4e6f-8091-a2b3c4d5e6f7';
const _fridgeCut = 'c7d8e9f0-1a2b-4c3d-8e4f-5a6b7c8d9e0f';
const String _goat = MockOccasionsRepository.goatId;
const _goatSize = '3d4e5f6a-7b8c-4d9e-8f0a-1b2c3d4e5f60';

void main() {
  group('contract JSON', () {
    test('§5.1 estimate', () {
      final e = OccasionEstimate.fromJson(jsonDecode(_estimateJson) as Json);
      expect(e.totalHalalas, 302500);
      expect(e.vatHalalas, 39457);
      expect(e.depositPct, 30);
      expect(e.depositHalalas, 90750);
      expect(e.balanceHalalas, 211750);
      expect(e.needsQuote, isFalse);
      expect(e.reviewReason, isNull);
      expect(e.lines.single.id, isNull);
      expect(e.lines.single.unitPriceHalalas, 150000);
      expect(e.lines.single.totalHalalas, 300000);
      expect(e.lines.single.cuttingName?.ar, 'تقطيع ثلاجة');
      expect(e.breakdown.map((b) => b.kind), [BreakdownKind.line, BreakdownKind.delivery, BreakdownKind.vat]);
      expect(e.breakdown.last.label.ar, 'شامل ضريبة القيمة المضافة 15%');
      // The vat line is informational: the total is the sum of the others.
      expect(e.breakdown.where((b) => b.kind != BreakdownKind.vat).fold(0, (n, b) => n + b.amountHalalas), 302500);
    });

    test('§5.3 detail', () {
      final d = OccasionDetail.fromJson(jsonDecode(_detailJson) as Json);
      expect(d.number, 'OC-1042');
      expect(d.status, OccasionStatus.depositPaid);
      expect(d.type.code, 'aqiqah');
      expect(d.carcasses, 2);
      expect(d.window, (start: '12:00', end: '14:00'));
      expect(d.fulfilment, OccasionFulfilment.delivery);
      expect(d.address?.text, 'الرياض، الياسمين، شارع 12');
      expect((d.estimateHalalas, d.quotedHalalas, d.totalHalalas, d.vatHalalas), (302500, 302500, 302500, 39457));
      expect((d.depositHalalas, d.balanceHalalas, d.refundOnCancelHalalas), (90750, 211750, 90750));
      expect(d.quote?.carcassUnitHalalas, isNull);
      expect(d.quote?.expiresAt, DateTime.utc(2027, 1, 6, 9));
      expect(d.balanceDueAt, DateTime.utc(2027, 1, 12, 21));
      expect(d.part(OccasionPaymentPartKind.deposit)?.status, OccasionPartStatus.paid);
      expect(d.part(OccasionPaymentPartKind.balance)?.status, OccasionPartStatus.due);
      expect(d.part(OccasionPaymentPartKind.balance)?.opensAt, DateTime.utc(2027, 1, 4, 9, 6, 10));
      expect(d.paymentMethods, ['mada', 'card', 'cod']);
      expect(d.allowedActions, [
        OccasionAction.payBalance,
        OccasionAction.chooseCodBalance,
        OccasionAction.cancel,
      ]);
      expect(d.orderNumber, 'JZ-270104-0007');
      expect(d.timeline.map((t) => t.kind), ['created', 'quoted', 'accepted', 'deposit_paid']);
      expect(d.timeline[1].actorType, 'system');
      expect(d.createdAt.isUtc, isTrue);
    });

    test('a pickup point keeps both languages from a map, and a plain string for both', () {
      final m = OccasionPickupPoint.fromJson(const {
        'name': {'ar': 'جزلة', 'en': 'Jazlah'},
        'address': {'ar': 'الرياض', 'en': 'Riyadh'},
      });
      expect((m.name.of('en'), m.address.of('ar')), ('Jazlah', 'الرياض'));
      final plain = OccasionPickupPoint.fromJson(const {'name': 'جزلة', 'address': 'الرياض'});
      expect((plain.name.of('en'), plain.address.of('en')), ('جزلة', 'الرياض'));
    });

    test('unknown status and actions', () {
      expect(OccasionStatus.from('draft'), OccasionStatus.unknown);
      expect(OccasionAction.listFrom(['quote', 'accept', 'reject']), [OccasionAction.accept]);
    });
  });

  test("a part's `void` (a cancelled COD balance, OCC-F5) is its own status, not `locked`", () {
    expect(OccasionPartStatus.from('void'), OccasionPartStatus.voided);
  });

  test('halfUp mirrors the API rounding (§4)', () {
    expect(halfUp(998567 * 15, 115), 130248); // VAT of 998,567
    expect(halfUp(998567 * 30, 100), 299570); // 30% deposit, balance 698,997
    expect(998567 - halfUp(998567 * 30, 100), 698997);
    expect(halfUp(288000 * 25, 100), 72000); // Ex C at 25%
    expect(halfUp(288000 * 15, 115), 37565);
    expect(288000 - halfUp(288000 * 25, 100), 216000);
  });

  group('mock', () {
    var now = DateTime.utc(2026, 12, 23, 9);
    late MockOccasionsRepository repo;
    late String day; // the earliest day, available

    setUp(() async {
      now = DateTime.utc(2026, 12, 23, 9);
      repo = MockOccasionsRepository(now: () => now, delay: Duration.zero, seed: false);
      day = (await repo.availability(fulfilment: OccasionFulfilment.pickup)).earliestDate!;
    });

    OccasionRequestInput input({
      List<OccasionLineInput>? lines,
      OccasionFulfilment fulfilment = OccasionFulfilment.delivery,
      String? notes,
    }) => OccasionRequestInput(
      typeId: MockOccasionsRepository.aqiqahId,
      hostName: 'أبو خالد',
      guestCount: 60,
      eventDate: day,
      window: (start: '12:00', end: '14:00'),
      fulfilment: fulfilment,
      addressId: 'a1',
      lines:
          lines ??
          const [
            OccasionLineInput(
              productId: _naemi,
              sizeId: _naemiSize,
              quantity: 2,
              cuttingStyleId: _fridgeCut,
              packaging: 'vacuum',
            ),
          ],
      notes: notes,
    );

    Future<Object?> error(Future<Object?> f) async {
      try {
        await f;
      } on ApiError catch (e) {
        return e.code;
      }
      return null;
    }

    test('ids match numbers; a reused Idempotency-Key with another body is refused', () async {
      final a = await repo.submit(input(), idempotencyKey: 'k1');
      expect((a.id, a.number), ('oc-1042', 'OC-1042'));
      expect((await repo.submit(input(), idempotencyKey: 'k1')).id, a.id);
      expect(await error(repo.submit(input(notes: 'بدون عظم'), idempotencyKey: 'k1')), 'IDEMPOTENCY_KEY_REUSED');
      expect((await repo.submit(input())).number, 'OC-1043');
    });

    test('redirect payments: pending until settled; the same key replays, a new key replaces it (#959)', () async {
      final r = MockOccasionsRepository(now: () => now, delay: Duration.zero, seed: false, redirectPayments: true);
      final q = await r.submit(input());
      await r.acceptQuote(q.id);
      final p = await r.pay(q.id, part: OccasionPaymentPartKind.deposit, idempotencyKey: 'p1');
      expect(p.next?.amount, 90750);
      expect(p.occasion.part(OccasionPaymentPartKind.deposit)?.status, OccasionPartStatus.pending);
      expect(p.occasion.payPending, isTrue);
      final again = await r.pay(q.id, part: OccasionPaymentPartKind.deposit, idempotencyKey: 'p1');
      expect(again.next?.redirectUrl, p.next?.redirectUrl);
      expect(
        await error(r.pay(q.id, part: OccasionPaymentPartKind.full, idempotencyKey: 'p2')),
        'PAYMENT_IN_PROGRESS',
      );
      final retry = await r.pay(q.id, part: OccasionPaymentPartKind.deposit, idempotencyKey: 'p3');
      expect(retry.occasion.part(OccasionPaymentPartKind.deposit)?.status, OccasionPartStatus.pending);
      final replay = await r.pay(q.id, part: OccasionPaymentPartKind.deposit, idempotencyKey: 'p3');
      expect(replay.next?.paymentId, retry.next?.paymentId);
      r.settle(q.id);
      final d = await r.detail(q.id);
      expect(
        (d.status, d.part(OccasionPaymentPartKind.deposit)?.status),
        (OccasionStatus.depositPaid, OccasionPartStatus.paid),
      );
    });

    test('availability: 7 days lead, one full and one closed day, a4 not covered', () async {
      final a = await repo.availability(fulfilment: OccasionFulfilment.delivery, addressId: 'a1');
      expect(a.earliestDate, '2026-12-30');
      expect(a.days[1].status, OccasionDayStatus.full);
      expect(a.days[4].status, OccasionDayStatus.closed);
      expect(a.arrivalWindows, hasLength(3));
      final off = await repo.availability(fulfilment: OccasionFulfilment.delivery, addressId: 'a4');
      expect(off.covered, isFalse);
      expect(off.days, isEmpty);
      expect(await error(repo.availability(fulfilment: OccasionFulfilment.delivery)), 'VALIDATION_FAILED');
    });

    test('Ex A estimate', () async {
      final e = await repo.estimate(input().priced);
      expect((e.totalHalalas, e.vatHalalas, e.depositHalalas, e.balanceHalalas), (302500, 39457, 90750, 211750));
      expect(e.needsQuote, isFalse);
    });

    test('an estimate needs only the lines: no day check, delivery priced, sent fields still checked', () async {
      final lines = input().lines;
      final e = await repo.estimate(OccasionEstimateInput(lines: lines));
      expect(e.totalHalalas, 302500); // delivery by default, at the fee, with no address
      final pickup = await repo.estimate(OccasionEstimateInput(lines: lines, fulfilment: OccasionFulfilment.pickup));
      expect(pickup.totalHalalas, 300000);
      expect((await repo.estimate(OccasionEstimateInput(lines: lines, notes: 'بدون عظم'))).needsQuote, isTrue);
      expect(await error(repo.estimate(OccasionEstimateInput(lines: lines, addressId: 'a4'))), 'ADDRESS_NOT_COVERED');
      expect(
        await error(repo.estimate(OccasionEstimateInput(lines: lines, eventDate: '2026-12-01'))),
        'DAY_NOT_AVAILABLE',
      );
      expect(
        await error(repo.estimate(OccasionEstimateInput(lines: lines, window: (start: '09:00', end: '10:00')))),
        'VALIDATION_FAILED',
      );
      expect(await error(repo.estimate(const OccasionEstimateInput(lines: []))), 'VALIDATION_FAILED');
      expect(
        OccasionEstimateInput(lines: lines).toJson().keys,
        ['lines'],
        reason: 'unsent fields stay out of the body',
      );
    });

    test('Ex C cook extra × quantity; pickup with a cook dish is refused', () async {
      const goat = [OccasionLineInput(productId: _goat, sizeId: _goatSize, quantity: 3, cookDishId: 'dish-mandi')];
      final e = await MockOccasionsRepository(
        now: () => now,
        delay: Duration.zero,
        seed: false,
        depositPct: 25,
      ).estimate(input(lines: goat).priced);
      expect(e.lines.single.cookExtraHalalas, 18000);
      expect(e.lines.single.totalHalalas, 288000);
      expect(e.breakdown.firstWhere((b) => b.kind == BreakdownKind.cook).amountHalalas, 18000);
      expect(e.totalHalalas, 290500);
      expect(e.vatHalalas, 37891); // 290,500 × 15 / 115 = 37,891.3
      expect((e.depositHalalas, e.balanceHalalas), (72625, 217875));
      expect(
        await error(repo.estimate(input(lines: goat, fulfilment: OccasionFulfilment.pickup).priced)),
        'FULFILMENT_NOT_SUPPORTED',
      );
    });

    test('validation names the fields', () async {
      try {
        await repo.submit(
          OccasionRequestInput(
            typeId: MockOccasionsRepository.aqiqahId,
            hostName: ' ',
            eventDate: day,
            window: (start: '09:00', end: '10:00'),
            fulfilment: OccasionFulfilment.delivery,
            lines: const [],
          ),
        );
        fail('no error');
      } on ApiError catch (e) {
        expect(e.code, 'VALIDATION_FAILED');
        expect(e.invalidFields, {'hostName', 'window', 'addressId', 'lines'});
      }
    });

    test('review rule: carcasses, then notes', () async {
      final six = await repo.submit(
        input(
          lines: const [OccasionLineInput(productId: _naemi, sizeId: _naemiSize, quantity: 6)],
        ),
      );
      expect((six.status, six.reviewReason, six.quote), (OccasionStatus.needsQuote, 'carcasses', null));
      expect(six.allowedActions, [OccasionAction.cancel]);
      final notes = await repo.submit(input(notes: 'بدون عظم للأطفال'));
      expect((notes.status, notes.reviewReason), (OccasionStatus.needsQuote, 'notes'));
      expect((await repo.submit(input())).status, OccasionStatus.quoted);
    });

    test('accept, and accept after expiry', () async {
      final q = await repo.submit(input());
      expect(q.allowedActions, [OccasionAction.accept, OccasionAction.requestChange, OccasionAction.cancel]);
      expect(q.quoteExpiresAt, now.add(const Duration(hours: 48)));
      final a = await repo.acceptQuote(q.id);
      expect(a.status, OccasionStatus.accepted);
      expect(a.allowedActions, [OccasionAction.payDeposit, OccasionAction.payFull, OccasionAction.cancel]);
      expect(await error(repo.acceptQuote(q.id)), 'OCCASION_ACTION_NOT_ALLOWED');

      final late = await repo.submit(input());
      now = now.add(const Duration(hours: 48)); // exactly at quoteExpiresAt is already expired
      expect(await error(repo.acceptQuote(late.id)), 'OCCASION_QUOTE_EXPIRED');
      expect(await error(repo.pay(a.id, part: OccasionPaymentPartKind.deposit)), 'OCCASION_QUOTE_EXPIRED');
      expect((await repo.detail(late.id)).status, OccasionStatus.expired);
    });

    test('request change from quoted', () async {
      final q = await repo.submit(input());
      final c = await repo.requestChange(q.id, 'نبيها 3 بدل 2');
      expect(
        (c.status, c.reviewReason, c.changeRequestNote),
        (OccasionStatus.needsQuote, 'change_request', 'نبيها 3 بدل 2'),
      );
      expect(c.quote, isNull);
      expect(await error(repo.requestChange(q.id, 'x')), 'OCCASION_ACTION_NOT_ALLOWED');
    });

    test('deposit, balance in cash, cancel with refund', () async {
      final q = await repo.submit(input());
      await repo.acceptQuote(q.id);
      final paid = await repo.pay(q.id, part: OccasionPaymentPartKind.deposit);
      final d = paid.occasion;
      expect(paid.next, isNull);
      expect(d.status, OccasionStatus.depositPaid);
      expect(d.part(OccasionPaymentPartKind.deposit)?.status, OccasionPartStatus.paid);
      expect(d.part(OccasionPaymentPartKind.balance)?.status, OccasionPartStatus.due);
      expect(d.allowedActions, [OccasionAction.payBalance, OccasionAction.chooseCodBalance, OccasionAction.cancel]);
      expect(d.orderId, isNotNull);
      expect(d.refundOnCancelHalalas, 90750);
      // The day held the carcasses.
      final a = await repo.availability(fulfilment: OccasionFulfilment.pickup);
      expect(a.days.first.remaining, 18);

      final cod = await repo.balanceCod(q.id);
      expect((cod.status, cod.balanceMethod), (OccasionStatus.scheduled, 'cod'));
      expect(cod.part(OccasionPaymentPartKind.balance)?.status, OccasionPartStatus.cod);
      expect(cod.refundOnCancelHalalas, 90750);

      final c = await repo.cancel(q.id, refundTo: 'wallet');
      expect((c.status, c.cancelledBy), (OccasionStatus.cancelled, 'customer'));
      expect(c.allowedActions, isEmpty);
      expect(c.part(OccasionPaymentPartKind.deposit)?.refundedHalalas, 90750);
      final refund = c.refunds.single;
      expect((refund.amountHalalas, refund.destination, refund.status), (90750, 'wallet', 'succeeded'));
      expect((await repo.availability(fulfilment: OccasionFulfilment.pickup)).days.first.remaining, 20);
    });

    test('pay balance online, and a full day refuses the first payment', () async {
      final q = await repo.submit(input());
      await repo.acceptQuote(q.id);
      await repo.pay(q.id, part: OccasionPaymentPartKind.deposit);
      final s = (await repo.pay(q.id, part: OccasionPaymentPartKind.balance, method: 'card')).occasion;
      expect(s.status, OccasionStatus.scheduled);
      expect(s.refundOnCancelHalalas, 302500);

      final big = await repo.submit(
        input(
          lines: const [OccasionLineInput(productId: _naemi, sizeId: _naemiSize, quantity: 5)],
        ),
      );
      await repo.acceptQuote(big.id);
      // Fill the day: 18 left after the first request; 4 more of 5 carcasses take 20.
      for (var i = 0; i < 3; i++) {
        final r = await repo.submit(
          input(
            lines: const [OccasionLineInput(productId: _naemi, sizeId: _naemiSize, quantity: 5)],
          ),
        );
        await repo.acceptQuote(r.id);
        await repo.pay(r.id, part: OccasionPaymentPartKind.full);
      }
      expect(await error(repo.pay(big.id, part: OccasionPaymentPartKind.deposit)), 'DAY_FULL');
    });
  });
}
