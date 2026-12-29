// A reserved animal on a simulator against a local API: visit → check-in → register → deposit → schedule → order, and
// the link to an occasion request. The farm's side and the occasion go over HTTP, everything else through the app.
//   flutter test integration_test/animals_test.dart --flavor dev --dart-define=API_BASE_URL=http://localhost:3010 -d <device>
// The API needs: the seed and its AUTH_REVIEW_ACCOUNTS, PAYMENT_PROVIDER=fake, the `visits`, `occasions`, `wallet` and
// `cancellation` flags, visits open with a 50 SAR fee and its credit at the seeded butchery and the platform vendor,
// +966500000006 as the platform vendor's user, its products in the occasion settings, and a slot still ahead today that the customer has not
// booked. Skipped with USE_MOCKS=true.
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:go_router/go_router.dart';
import 'package:integration_test/integration_test.dart';
import 'package:jazlah/app/bootstrap.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/core/widgets/j_chip.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart' show newIdempotencyKey;
import 'package:shared_preferences/shared_preferences.dart';
import 'package:webview_flutter/webview_flutter.dart';

typedef _Json = Map<String, dynamic>;

List<_Json> _items(_Json page) => (page['items'] as List).cast<_Json>();

void main() {
  IntegrationTestWidgetsFlutterBinding.ensureInitialized();
  final api = Dio(BaseOptions(baseUrl: const Env(Flavor.dev).apiBaseUrl));

  Future<_Json> call(String method, String path, {String? token, Object? body}) async {
    try {
      final r = await api.request<dynamic>(
        path,
        data: body,
        options: Options(
          method: method,
          headers: {if (token != null) 'authorization': 'Bearer $token', 'idempotency-key': newIdempotencyKey()},
        ),
      );
      final data = r.data as Object;
      return data is List ? {'items': data} : data as _Json;
    } on DioException catch (e) {
      fail('$method $path: ${e.response?.statusCode} ${e.response?.data}');
    }
  }

  Future<String> signIn(String phone, String code, String audience) async {
    final who = {'phone': phone, 'audience': audience};
    await call('POST', '/v1/public/auth/otp/request', body: who);
    final r = await call('POST', '/v1/public/auth/otp/verify', body: {...who, 'code': code, 'devicePlatform': 'ios'});
    return r['accessToken'] as String;
  }

  testWidgets('from the visit to the order, and to an occasion', (t) async {
    await const FlutterSecureStorage().deleteAll();
    final prefs = await SharedPreferences.getInstance();
    await prefs.clear();
    await prefs.setString('locale', 'ar');
    await prefs.setBool('onboardingSeen', true);
    await prefs.setBool('installed', true);
    await prefs.setString('location.selected', '{"lat":21.4005,"lng":39.8605,"line":"العزيزية","covered":true}');

    Future<void> settle() async {
      await t.pump(const Duration(seconds: 1));
      await t.pumpAndSettle();
    }

    Future<void> shoot(String name) async {
      // The run's log tells an outside script when to shoot (`xcrun simctl io <device> screenshot`).
      // ignore: avoid_print
      print('SHOT $name');
      await Future<void>.delayed(const Duration(seconds: 3));
    }

    Future<void> shot(String name) async {
      await settle();
      await shoot(name);
    }

    Future<void> waitFor(Finder f) async {
      for (var i = 0; i < 80 && f.evaluate().isEmpty; i++) {
        await t.pump(const Duration(milliseconds: 250));
      }
      if (f.evaluate().isEmpty) {
        await shoot('missing');
        fail('$f; on screen: ${t.widgetList<Text>(find.byType(Text)).map((x) => x.data).nonNulls.join(' | ')}');
      }
      await t.pump(const Duration(milliseconds: 500));
    }

    void go(String route) => GoRouter.of(t.element(find.byType(Scaffold).first)).go(route);

    Future<void> tap(String text) async {
      final f = find.text(text, skipOffstage: false); // also below the fold
      await waitFor(f);
      await t.ensureVisible(f.last);
      await settle();
      await t.tap(f.last);
      await t.pump(const Duration(milliseconds: 500));
    }

    /// Approves the payment on the fake provider's page, as its button does.
    Future<void> approve(String name) async {
      final page = find.byType(WebViewWidget);
      await waitFor(page);
      final web = WebViewController.fromPlatform(t.widget<WebViewWidget>(page).platform.params.controller);
      for (var i = 0; i < 40; i++) {
        await t.pump(const Duration(milliseconds: 500));
        if ('${await web.runJavaScriptReturningResult('document.forms.length')}'.startsWith('2')) break;
      }
      await shoot('$name-pay-page');
      // The page's CSP upgrades its form to https, which a local API doesn't serve: the approval is posted from here,
      // then the page follows its redirect to the return url.
      final approved = await api.post<void>(
        '${await web.currentUrl()}/approve',
        options: Options(followRedirects: false, validateStatus: (s) => s == 303),
      );
      await web.loadRequest(Uri.parse(approved.headers.value('location')!));
      for (var i = 0; i < 40 && page.evaluate().isNotEmpty; i++) {
        await t.pump(const Duration(milliseconds: 250));
      }
      expect(page, findsNothing, reason: 'the page closes at the return url');
    }

    /// Books today's last slot at [vendorId] and pays the fee in the app; answers the booking's id.
    Future<String> book(String customer, String vendorId, String name) async {
      go('/services/visits/$vendorId');
      await waitFor(find.byType(JChip));
      await t.tap(find.byType(JChip).last);
      await shot('$name-book');
      await tap('تأكيد الحجز');
      await waitFor(find.text('طريقة دفع الرسوم'));
      await tap('بطاقة مدى');
      await shot('$name-book-methods');
      await t.tap(find.textContaining('ادفع ').last);
      await approve('$name-fee');
      await waitFor(find.text('مؤكد'));
      await shot('$name-booked');
      final mine = _items(await call('GET', '/v1/customer/visits', token: customer));
      return mine.firstWhere((b) => b['status'] == 'booked' && (b['vendor'] as _Json)['id'] == vendorId)['id']
          as String;
    }

    /// The farm checks the visit in, then registers [product] (its first one by default) with a 500 SAR deposit.
    Future<String> register(String vendor, String booking, {String? product}) async {
      await call('POST', '/v1/vendor/visits/$booking/check-in', token: vendor, body: <String, dynamic>{});
      final products = _items(await call('GET', '/v1/vendor/animals/products', token: vendor));
      final p = products.firstWhere((x) => product == null || x['id'] == product);
      final animal = await call(
        'POST',
        '/v1/vendor/visits/$booking/animals',
        token: vendor,
        body: {
          'productId': p['id'],
          'sizeId': ((p['sizes'] as List).first as _Json)['id'],
          'tagNumber': 'SA-${DateTime.now().millisecondsSinceEpoch % 1000000}',
          'weightKg': 38.5,
          'ageMonths': 14,
          'agreedPriceHalalas': 210000,
          'depositHalalas': 50000,
        },
      );
      return animal['id'] as String;
    }

    /// Pays the deposit of the animal on screen.
    Future<void> payDeposit(String name) async {
      final pay = find.textContaining('ادفع العربون ').hitTestable();
      await waitFor(pay);
      await t.tap(pay.last);
      await tap('بطاقة مدى');
      await shot('$name-deposit-methods');
      await t.tap(pay.last);
      await approve('$name-deposit');
      await waitFor(find.text('اختر يوم الذبح'));
      await shot('$name-deposit-paid');
    }

    final customer = await signIn('+966500000001', '111111', 'customer');
    final butchery = await signIn('+966500000002', '222222', 'vendor');
    final platform = await signIn('+966500000006', '666666', 'vendor');
    final farms = _items(await call('GET', '/v1/public/visit-vendors'));
    String farm({required bool ours}) =>
        farms.firstWhere((v) => ((v['name'] as _Json)['ar'] == 'جزلة') == ours)['id'] as String;
    await Future<void>.delayed(const Duration(seconds: 2)); // the code's resend wait

    await bootstrap(Flavor.dev);
    await settle();
    await t.enterText(find.byType(TextField), '500000001');
    await t.testTextInput.receiveAction(TextInputAction.done);
    await t.pump(const Duration(seconds: 3));
    await settle();
    await t.enterText(find.byType(TextField), '111111');
    await t.pump(const Duration(seconds: 3));
    await shot('home');

    // 1. The butchery's farm: visit, deposit, slaughter order.
    final booking = await book(customer, farm(ours: false), 'a');
    final animal = await register(butchery, booking);
    go('/account/animals');
    await waitFor(find.text('عربون مستحق'));
    await shot('a-list');
    go('/visits/$booking');
    await waitFor(find.text('عربون مستحق', skipOffstage: false));
    await t.ensureVisible(find.text('عربون مستحق', skipOffstage: false).last);
    await shot('a-visit-with-animal');
    await tap('عربون مستحق');
    await waitFor(find.text('ادفع العربون لفتح المواعيد'));
    await shot('a-reserved');
    await payDeposit('a');

    await tap('تأكيد موعد الذبح');
    await waitFor(find.text('تأكيد الطلب'));
    await waitFor(find.text('طريقة الدفع', skipOffstage: false));
    await shot('a-schedule-top');
    await t.ensureVisible(find.text('طريقة الدفع', skipOffstage: false));
    await tap('بطاقة مدى');
    await shot('a-schedule-bottom');
    await tap('تأكيد الطلب');
    await approve('a-order');
    await t.pump(const Duration(seconds: 5));
    await shot('a-after-payment');

    final after = await call('GET', '/v1/customer/animals/$animal', token: customer);
    expect(after['status'], 'scheduled', reason: '$after');
    go('/account/animals/$animal');
    await waitFor(find.text('تم تأكيد الموعد'));
    await shot('a-scheduled');
    await tap('تتبّع الطلب');
    await waitFor(find.text('حالة الطلب'));
    await shot('a-order');

    // 2. The platform's farm: the animal of an occasion request.
    final booking2 = await book(customer, farm(ours: true), 'b');
    final product = _items(await call('GET', '/v1/customer/occasions/products', token: customer)).first['id'] as String;
    final animal2 = await register(platform, booking2, product: product);
    final detail = await call('GET', '/v1/public/products/$product');
    _Json first(String key) => (detail[key] as List).first as _Json;
    final request = await call(
      'POST',
      '/v1/customer/occasions',
      token: customer,
      body: {
        'typeId': _items(await call('GET', '/v1/public/occasions/types')).first['id'],
        'hostName': 'أبو خالد',
        'guestCount': 40,
        'eventDate': DateTime.now().toUtc().add(const Duration(days: 6, hours: 3)).toIso8601String().substring(0, 10),
        'window': {'start': '12:00', 'end': '14:00'},
        'fulfilment': 'delivery',
        'addressId': _items(await call('GET', '/v1/customer/addresses', token: customer)).first['id'],
        // Notes send the request to review: it waits for a price, as linking needs.
        'notes': 'أبغى ذبيحتي من المزرعة',
        'lines': [
          {
            'productId': product,
            'sizeId': first('sizes')['id'],
            'quantity': 1,
            'cuttingStyleId': first('cuttings')['cuttingStyleId'],
            'packaging': first('packagings')['packaging'],
            'exclusionItemIds': <String>[],
          },
        ],
      },
    );
    go('/account/animals/$animal2');
    await payDeposit('b');
    await tap('اربطه بطلب مناسبة');
    await waitFor(find.text('ربط الحيوان'));
    await t.tap(find.textContaining(' · ').hitTestable().last);
    await shot('b-link-sheet');
    await tap('ربط الحيوان');
    await waitFor(find.text('عرض طلب المناسبة'));
    await shot('b-linked');
    await tap('عرض طلب المناسبة');
    await waitFor(find.text('المدفوع مسبقًا للحيوان المرتبط'));
    await shot('b-occasion');
    final linked = await call('GET', '/v1/customer/occasions/${request['id']}', token: customer);
    expect((linked['linkedAnimal'] as _Json)['id'], animal2);
    go('/account/animals');
    await waitFor(find.text('مرتبط بطلب مناسبة'));
    await shot('b-list');
  }, skip: Env.useMocks);
}
