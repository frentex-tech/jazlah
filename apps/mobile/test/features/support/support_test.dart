import 'package:flutter/widgets.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/checkout/domain/order.dart';
import 'package:jazlah/features/orders/presentation/order_detail_screen.dart';
import 'package:jazlah/features/profile/domain/customer_profile.dart';
import 'package:jazlah/features/profile/presentation/account_screen.dart';
import 'package:jazlah/features/profile/presentation/profile_providers.dart';
import 'package:jazlah/features/support/presentation/support.dart';
import 'package:jazlah/features/support/presentation/support_screen.dart';

import '../../helpers/fake_api.dart';
import '../../helpers/order_fakes.dart';
import '../../helpers/pump_screen.dart';

const Map<String, dynamic> _support = {
  'support': {'whatsapp': '+966 50 000 0004', 'phone': '+966112345678'},
};

void main() {
  final opened = <Uri>[];
  Future<bool> launch(Uri uri) async {
    opened.add(uri);
    return true;
  }

  setUp(opened.clear);

  group('settings', () {
    Future<SupportContact?> read(Object? body) async {
      final c = ProviderContainer(
        overrides: [
          featureMocksProvider.overrideWithValue(false),
          apiOn(FakeHttp((_) => body is Map ? {...clientSettingsJson(), ...body} : body)),
        ],
      );
      addTearDown(c.dispose);
      return c.read(supportContactProvider.future);
    }

    test('no support, both numbers null or blank, or a 501: null (build 4 email)', () async {
      expect(await read({'minOrderHalalas': 1}), isNull);
      expect(
        await read({
          'support': {'whatsapp': null, 'phone': ' '},
        }),
        isNull,
      );
      expect(await read(notImplemented('X')), isNull);
    });

    test('either number is enough; WhatsApp takes the digits and the prefilled text', () async {
      final c = await read({
        'support': {'whatsapp': '+966 50 000 0004', 'phone': null},
      });
      expect(c!.phone, isNull);
      expect(c.phoneUri, isNull);
      expect(c.whatsappUri('طلب 10482').toString(), startsWith('https://wa.me/966500000004?text='));
      expect(c.whatsappUri('طلب 10482')!.queryParameters['text'], 'طلب 10482');
    });
  });

  group('account «المساعدة والدعم»', () {
    const profile = CustomerProfile(
      phone: '+966512345678',
      fullName: 'عبدالرحمن',
      email: null,
      preferredLanguage: 'ar',
      marketingConsent: false,
    );
    List<dynamic> overrides() => [
      sessionProvider.overrideWith(_SignedIn.new),
      profileProvider.overrideWith((_) async => profile),
      urlLauncherProvider.overrideWithValue(launch),
    ];

    testWidgets('without support numbers it opens the email, like build 4', (t) async {
      await t.pumpScreen(const AccountScreen(), overrides: overrides());
      await t.pumpAndSettle();
      await t.ensureVisible(find.text('المساعدة والدعم'));
      await t.tap(find.text('المساعدة والدعم'));
      await t.pumpAndSettle();
      expect(opened.single.scheme, 'mailto');
    });

    testWidgets('with them it opens the support screen', (t) async {
      await t.pumpScreen(const AccountScreen(), overrides: overrides(), clientSettings: _support);
      await t.pumpAndSettle();
      await t.ensureVisible(find.text('المساعدة والدعم'));
      await t.tap(find.text('المساعدة والدعم'));
      await t.pumpAndSettle();
      expect(opened, isEmpty);
      expect(find.text('route:/support'), findsOneWidget);
    });
  });

  testWidgets('support screen: WhatsApp carries the order number, phone calls, email stays', (t) async {
    await t.pumpScreen(
      const SupportScreen(orderNumber: '10482'),
      overrides: [urlLauncherProvider.overrideWithValue(launch)],
      clientSettings: _support,
    );
    await t.pumpAndSettle();
    expect(find.text('كيف نساعدك؟'), findsOneWidget);
    expect(find.text('إلغاء طلب واسترداد المبلغ'), findsNothing, reason: 'the cancellation flag is off');
    await t.tap(find.text('واتساب'));
    await t.tap(find.text('اتصال هاتفي'));
    await t.tap(find.text('البريد الإلكتروني'));
    await t.pump();
    expect(opened[0].host, 'wa.me');
    expect(opened[0].queryParameters['text'], 'مرحبًا، أحتاج مساعدة في الطلب رقم 10482.');
    expect(opened[1].toString(), 'tel:+966112345678');
    expect(opened[2].scheme, 'mailto');
    expect(opened[2].queryParameters['subject'], 'طلب 10482');
  });

  testWidgets('support screen: the help links follow their flags', (t) async {
    await t.pumpScreen(
      const SupportScreen(),
      clientSettings: _support,
      flags: {Feature.cancellation, Feature.complaints},
    );
    await t.pumpAndSettle();
    expect(find.text('إلغاء طلب واسترداد المبلغ'), findsOneWidget);
    await t.tap(find.text('الإبلاغ عن مشكلة في طلب'));
    await t.pumpAndSettle();
    expect(find.text('route:/orders'), findsOneWidget);
  });

  group('order page', () {
    testWidgets('no help link without support numbers (build 4)', (t) async {
      await pumpOrderScreen(t, const OrderDetailScreen(id: 'o-1'), status: OrderStatus.preparing);
      await t.drag(find.byType(Scrollable).first, const Offset(0, -3000));
      await t.pumpAndSettle();
      expect(find.text('تحتاج مساعدة في هذا الطلب؟'), findsNothing);
    });

    testWidgets('«تحتاج مساعدة» opens support with the order number', (t) async {
      final orders = await pumpOrderScreen(
        t,
        const OrderDetailScreen(id: 'o-1'),
        status: OrderStatus.preparing,
        clientSettings: _support,
      );
      final link = find.text('تحتاج مساعدة في هذا الطلب؟');
      await t.scrollUntilVisible(link, 300, scrollable: find.byType(Scrollable).first);
      await t.pumpAndSettle();
      await t.tap(link);
      await t.pumpAndSettle();
      expect(find.text('route:/support'), findsOneWidget);
      expect(orders.orders.single.number, isNotEmpty);
    });
  });
}

class _SignedIn extends SessionController {
  @override
  SessionStatus build() => SessionStatus.signedIn;
}
