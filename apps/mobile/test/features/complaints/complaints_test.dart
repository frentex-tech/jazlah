import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/core/widgets/widgets.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/complaints/data/complaints_repository.dart';
import 'package:jazlah/features/complaints/domain/complaint.dart';
import 'package:jazlah/features/complaints/presentation/complaints_providers.dart';
import 'package:jazlah/features/complaints/presentation/complaints_screen.dart';
import 'package:jazlah/features/complaints/presentation/new_complaint_screen.dart';
import 'package:jazlah/features/orders/presentation/order_detail_screen.dart';
import 'package:jazlah/features/orders/presentation/orders_providers.dart';

import '../../helpers/order_fakes.dart';

const Set<Feature> _on = {Feature.complaints};

void main() {
  late MockComplaintsRepository complaints;
  final picked = <bool>[];

  List<dynamic> overrides({List<String> photos = const ['/tmp/a.jpg', '/tmp/b.jpg'], bool fail = false}) {
    complaints = MockComplaintsRepository(orderNumber: (_) => '10455', delay: Duration.zero);
    picked.clear();
    return [
      complaintsRepositoryProvider.overrideWithValue(complaints),
      photoPickerProvider.overrideWithValue(({required camera, required max}) async {
        picked.add(camera);
        if (fail) throw Exception('denied');
        return photos.take(max).toList();
      }),
    ];
  }

  group('order detail', () {
    testWidgets('no «الإبلاغ عن مشكلة» while the flag is off (build 4)', (t) async {
      await pumpOrderScreen(t, const OrderDetailScreen(id: 'o-1'), status: OrderStatus.delivered);
      expect(find.text('الإبلاغ عن مشكلة'), findsNothing);
    });

    testWidgets('a delivered order offers it; an order on its way does not', (t) async {
      await pumpOrderScreen(
        t,
        const OrderDetailScreen(id: 'o-1'),
        status: OrderStatus.delivered,
        flags: _on,
      );
      await t.tap(find.text('الإبلاغ عن مشكلة'));
      await t.pumpAndSettle();
      expect(find.text('route:/orders/o-1/complaint'), findsOneWidget);
    });

    testWidgets('not before delivery', (t) async {
      await pumpOrderScreen(
        t,
        const OrderDetailScreen(id: 'o-1'),
        status: OrderStatus.outForDelivery,
        flags: _on,
      );
      expect(find.text('الإبلاغ عن مشكلة'), findsNothing);
    });
  });

  testWidgets('type, description and photos, then the complaint status opens', (t) async {
    await pumpOrderScreen(
      t,
      const NewComplaintScreen(orderId: 'o-1'),
      status: OrderStatus.delivered,
      flags: _on,
      overrides: overrides(),
    );
    expect(find.text('أرفق صور المنتج (حتى 5 صور)'), findsOneWidget);
    // Nothing chosen yet: sending is off.
    await t.tap(find.text('إرسال الشكوى'));
    await t.pump();
    expect(await complaints.list(), hasLength(1), reason: 'only the seeded complaint');

    await t.tap(find.text('جودة المنتج'));
    await t.enterText(find.byType(EditableText), 'اللحم غير طازج');
    await t.ensureVisible(find.byIcon(JIcons.camera));
    await t.pumpAndSettle();
    await t.tap(find.byIcon(JIcons.camera));
    await t.pumpAndSettle();
    await t.tap(find.text('اختيار من الصور'));
    await t.pumpAndSettle();
    expect(picked, [false]);
    expect(find.bySemanticsLabel('حذف الصورة'), findsNWidgets(2));
    await t.tap(find.bySemanticsLabel('حذف الصورة').first);
    await t.pump();
    expect(find.bySemanticsLabel('حذف الصورة'), findsOneWidget);

    await t.tap(find.text('إرسال الشكوى'));
    await t.pumpAndSettle();
    expect(find.text('route:/account/complaints/c-2031'), findsOneWidget);
    final sent = await complaints.get('c-2031');
    expect(sent.type, ComplaintType.quality);
    expect(sent.description, 'اللحم غير طازج');
    expect(sent.photos, ['/tmp/b.jpg']);
    expect(sent.orderNumber, '10455');
  });

  testWidgets('a sent complaint re-reads the order, so the page underneath drops the button (#789)', (t) async {
    final orders = await pumpOrderScreen(
      t,
      const NewComplaintScreen(orderId: 'o-1'),
      status: OrderStatus.delivered,
      flags: _on,
      overrides: overrides(),
    );
    final container = ProviderScope.containerOf(t.element(find.byType(NewComplaintScreen)));
    final sub = container.listen(orderDetailProvider('o-1'), (_, _) {});
    addTearDown(sub.close);
    await t.tap(find.text('جودة المنتج'));
    await t.enterText(find.byType(EditableText), 'اللحم غير طازج');
    await t.pump();
    // The server no longer takes a complaint on it (the mock's canComplain follows the status).
    orders.orders[0] = orders.orders[0].copyWith(status: OrderStatus.cancelled);
    await t.tap(find.text('إرسال الشكوى'));
    await t.pumpAndSettle();
    expect(container.read(orderDetailProvider('o-1')).value?.canComplain, isFalse);
  });

  testWidgets('a refused photo permission says so and keeps the form', (t) async {
    await pumpOrderScreen(
      t,
      const NewComplaintScreen(orderId: 'o-1'),
      status: OrderStatus.delivered,
      flags: _on,
      overrides: overrides(fail: true),
    );
    await t.ensureVisible(find.byIcon(JIcons.camera));
    await t.pumpAndSettle();
    await t.tap(find.byIcon(JIcons.camera));
    await t.pumpAndSettle();
    await t.tap(find.text('التقاط صورة'));
    await t.pumpAndSettle();
    expect(picked, [true]);
    expect(find.textContaining('تعذّر إضافة الصورة'), findsOneWidget);
  });

  // QA9 L-3: a refusal re-reads the order too, so the order page underneath drops «الإبلاغ عن مشكلة».
  for (final (code, notAllowed) in [
    ('COMPLAINT_WINDOW_CLOSED', true),
    ('COMPLAINT_ALREADY_OPEN', true),
    ('FEATURE_DISABLED', false),
  ]) {
    testWidgets('$code meanwhile: the order re-reads without canComplain', (t) async {
      final orders = await pumpOrderScreen(
        t,
        const NewComplaintScreen(orderId: 'o-1'),
        status: OrderStatus.delivered,
        flags: _on,
        overrides: [complaintsRepositoryProvider.overrideWithValue(_Refusing(code))],
      );
      final container = ProviderScope.containerOf(t.element(find.byType(NewComplaintScreen)));
      final sub = container.listen(orderDetailProvider('o-1'), (_, _) {});
      addTearDown(sub.close);
      await t.tap(find.text('جودة المنتج'));
      await t.enterText(find.byType(EditableText), 'اللحم غير طازج');
      await t.pump();
      // The server no longer takes a complaint on it (the mock's canComplain follows the status).
      orders.orders[0] = orders.orders[0].copyWith(status: OrderStatus.cancelled);
      await t.tap(find.text('إرسال الشكوى'));
      await t.pumpAndSettle();
      expect(container.read(orderDetailProvider('o-1')).value?.canComplain, isFalse);
      expect(find.text('تعذّر إرسال الشكوى، حاول مرة أخرى.'), findsNothing);
      if (notAllowed) {
        expect(find.text('لا يمكن تقديم شكوى على هذا الطلب'), findsOneWidget);
        expect(find.text('إرسال الشكوى'), findsNothing);
      } else {
        expect(find.byType(NewComplaintScreen), findsNothing, reason: 'the flag is off: the screen closes');
      }
    });
  }

  testWidgets('a retry keeps the key; an edit after a failure gets a new one', (t) async {
    final repo = _Failing();
    await pumpOrderScreen(
      t,
      const NewComplaintScreen(orderId: 'o-1'),
      status: OrderStatus.delivered,
      flags: _on,
      overrides: [complaintsRepositoryProvider.overrideWithValue(repo)],
    );
    Future<void> send() async {
      await t.ensureVisible(find.text('إرسال الشكوى'));
      await t.pumpAndSettle();
      await t.tap(find.text('إرسال الشكوى'));
      await t.pump();
      // The failure toast covers the button until it is gone.
      for (var i = 0; i < 20 && find.textContaining('تعذّر إرسال').evaluate().isNotEmpty; i++) {
        await t.pump(const Duration(milliseconds: 500));
      }
      await t.pumpAndSettle();
    }

    await t.tap(find.text('جودة المنتج'));
    await t.enterText(find.byType(EditableText), 'اللحم غير طازح');
    await t.pump();
    await send();
    await send();
    await t.enterText(find.byType(EditableText), 'اللحم غير طازج');
    await t.pump();
    await send();
    expect(repo.keys, hasLength(3));
    expect(repo.keys[1], repo.keys[0], reason: 'the same form');
    expect(repo.keys[2], isNot(repo.keys[1]), reason: 'the typo fixed');
  });

  testWidgets('an order that cannot take a complaint shows the not-allowed state', (t) async {
    await pumpOrderScreen(
      t,
      const NewComplaintScreen(orderId: 'o-1'),
      status: OrderStatus.preparing,
      flags: _on,
      overrides: overrides(),
    );
    expect(find.text('لا يمكن تقديم شكوى على هذا الطلب'), findsOneWidget);
    expect(find.text('إرسال الشكوى'), findsNothing);
  });

  testWidgets('«شكاواي» lists them with their status and opens one', (t) async {
    final o = overrides();
    await complaints.create(orderId: 'o-1', type: ComplaintType.late, description: 'تأخر', photos: const []);
    await pumpOrderScreen(t, const ComplaintsScreen(), flags: _on, overrides: o);
    expect(find.text('شكوى رقم C-2031'), findsOneWidget);
    expect(find.text('قيد المراجعة'), findsOneWidget);
    expect(find.text('شكوى رقم C-1987'), findsOneWidget);
    expect(find.text('تم الحل'), findsOneWidget);
    await t.tap(find.text('شكوى رقم C-1987'));
    await t.pumpAndSettle();
    expect(find.text('route:/account/complaints/c-1987'), findsOneWidget);
  });

  testWidgets('a resolved complaint shows the decision and the refund', (t) async {
    await pumpOrderScreen(
      t,
      const ComplaintScreen(id: 'c-1987'),
      flags: _on,
      overrides: overrides(),
    );
    expect(find.text('حالة الشكوى'), findsOneWidget);
    expect(find.text('تم الحل'), findsOneWidget);
    expect(find.text('انتهت المراجعة'), findsOneWidget);
    expect(find.textContaining('أعدنا قيمة الصنف إلى محفظتك.'), findsOneWidget);
    expect(find.textContaining('أُعيد 45.00 ر.س إلى محفظتك.'), findsOneWidget);
  });

  testWidgets('a complaint of another account is not found', (t) async {
    await pumpOrderScreen(
      t,
      const ComplaintScreen(id: 'c-nope'),
      flags: _on,
      overrides: overrides(),
    );
    expect(find.text('الشكوى غير موجودة'), findsOneWidget);
  });

  test('the mock refuses more than five photos or no description', () async {
    final repo = MockComplaintsRepository(delay: Duration.zero);
    Future<Complaint> send(String d, int n) => repo.create(
      orderId: 'o-1',
      type: ComplaintType.other,
      description: d,
      photos: [for (var i = 0; i < n; i++) '/tmp/$i.jpg'],
    );
    await expectLater(send('x', maxComplaintPhotos + 1), throwsA(anything));
    await expectLater(send('  ', 0), throwsA(anything));
    expect((await send('x', maxComplaintPhotos)).photos, hasLength(maxComplaintPhotos));
  });
}

class _Refusing extends MockComplaintsRepository {
  _Refusing(this.code) : super(delay: Duration.zero);

  final String code;

  @override
  Future<Complaint> create({
    required String orderId,
    required ComplaintType type,
    required String description,
    required List<String> photos,
    String? idempotencyKey,
  }) async => throw ApiError(code: code);
}

class _Failing extends MockComplaintsRepository {
  _Failing() : super(delay: Duration.zero);

  final keys = <String?>[];

  @override
  Future<Complaint> create({
    required String orderId,
    required ComplaintType type,
    required String description,
    required List<String> photos,
    String? idempotencyKey,
  }) async {
    keys.add(idempotencyKey);
    throw const ApiError(code: 'NETWORK');
  }
}
