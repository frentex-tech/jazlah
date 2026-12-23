import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/core/storage/prefs.dart';
import 'package:jazlah/core/storage/token_storage.dart';
import 'package:jazlah/features/auth/data/auth_repository.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/cart/data/cart_repository.dart';
import 'package:jazlah/features/cart/domain/cart.dart';
import 'package:jazlah/features/cart/presentation/cart_providers.dart';
import 'package:jazlah/features/cart/presentation/cart_screen.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/cooking/domain/cooking.dart';
import 'package:jazlah/features/product/data/mock_product_repository.dart';
import 'package:jazlah/features/product/domain/product.dart';
import 'package:jazlah/features/product/presentation/product_providers.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../helpers/cart_fakes.dart';
import '../../helpers/fakes.dart';
import '../../helpers/pump_screen.dart';

const adha = CartItemInput(
  productId: 'p-falah-adha-naimi',
  sizeId: 'sz-adha-medium',
  cutId: MockProductRepository.adhaQuarters,
);
const dish = CartItemInput(productId: 'p-jazlah-mandi', sizeId: 'sz-dish');
const adhaCooked = CartItemInput(
  productId: 'p-falah-adha-naimi',
  sizeId: 'sz-adha-medium',
  cutId: MockProductRepository.adhaQuarters,
  cookDishId: 'dish-kabsa',
);

Matcher apiError(String code) => isA<ApiError>().having((e) => e.code, 'code', code);

/// The mock catalog, with «اطبخها لي» on the Naeemi Adha offer (adha §2.1 `cookingAllowed`).
Future<ProductDetail?> withCook(String id) async {
  final p = await MockCartRepository.catalogProduct(id);
  if (p == null || id != adha.productId) return p;
  return ProductDetail(
    id: p.id,
    vendorId: p.vendorId,
    name: p.name,
    sizes: p.sizes,
    cuts: p.cuts,
    cookOptions: const [
      CookOption(dishId: 'dish-kabsa', name: LocalizedText('كبسة', 'Kabsa'), extraHalalas: 6000, servesPeople: 6),
    ],
  );
}

Future<LocalCartRepository> device([ProductLookup? products]) async {
  SharedPreferences.setMockInitialValues({});
  return LocalCartRepository(await Prefs.load(), products ?? MockCartRepository.catalogProduct);
}

void main() {
  group('device cart: Adha isolation (adha §4.2)', () {
    test('Adha onto a regular cart of the same store: ADHA_CART_ISOLATED; replace empties it then adds', () async {
      final local = await device();
      await local.add(kebab); // v-falah, the Adha offers' store
      await expectLater(local.add(adha), throwsA(apiError(CartError.adhaIsolated)));
      final cart = await local.add(adha, replace: true);
      expect(cart.lines.single.item.productId, adha.productId);
      // And back: a regular line on the Adha cart.
      await expectLater(local.add(kebab), throwsA(apiError(CartError.adhaIsolated)));
    });

    test('checked before the store and the cooking checks', () async {
      final local = await device();
      await local.add(otherStore); // another store: would be CART_VENDOR_MISMATCH
      await expectLater(local.add(adha), throwsA(apiError(CartError.adhaIsolated)));
      await local.add(dish, replace: true); // a cooking cart: would be COOKING_CART_ISOLATED
      await expectLater(local.add(adha), throwsA(apiError(CartError.adhaIsolated)));
    });

    test('an Adha line with a cook option stays an Adha line', () async {
      final local = await device(withCook);
      await local.add(adhaCooked);
      final cart = await local.add(adha); // the same order type: no isolation
      expect(cart.lines, hasLength(2));
      await expectLater(local.add(dish), throwsA(apiError(CartError.adhaIsolated)));
      expect(EntriesCart.orderType(adhaCooked, await withCook(adha.productId)), 'adha');
    });

    test('merge: an Adha guest cart replaces a regular account cart of the same store', () async {
      final server = MockCartRepository(delay: Duration.zero);
      await server.add(kebab);
      final result = await server.merge([adha]);
      expect(result.replacedPreviousCart, isTrue);
      expect(result.cart.lines.single.item.productId, adha.productId);

      final again = await server.merge([kebab]); // and a regular guest cart replaces the Adha one
      expect(again.replacedPreviousCart, isTrue);
      expect(again.cart.lines.single.item.productId, kebab.productId);
    });
  });

  testWidgets('mocks: an Adha offer on a regular cart asks to empty it with the Adha text', (t) async {
    final server = MockCartRepository(delay: Duration.zero);
    await server.add(kebab);
    final tokens = MemoryTokens(const AuthTokens(accessToken: 'a', refreshToken: 'r'));
    await t.pumpScreen(
      Consumer(
        builder: (context, ref, _) {
          ref.watch(cartProvider); // as the product page's cart badge
          return TextButton(onPressed: () => addToCart(context, ref, adha), child: const Text('add'));
        },
      ),
      overrides: [
        tokenStorageProvider.overrideWithValue(tokens),
        authRepositoryProvider.overrideWithValue(MockAuthRepository(tokens)),
        productRepositoryProvider.overrideWithValue(MockProductRepository(delay: Duration.zero)),
        cartRepositoryProvider.overrideWithValue(server),
        cartSettingsProvider.overrideWithValue(MockCartRepository.opsSettings),
      ],
    );
    for (var i = 0; i < 3; i++) {
      await t.pump();
    }
    await t.tap(find.text('add'));
    await t.pump();
    await t.pump(const Duration(milliseconds: 500));
    expect(find.text('الأضحية لازم تكون في سلة لحالها، فرّغ السلة عشان تكمل'), findsOneWidget);
    await t.tap(find.text('تفريغ السلة والمتابعة'));
    await t.pump();
    await t.pump(const Duration(milliseconds: 500));
    expect((await server.get()).lines.single.item.productId, adha.productId);
  });
}
