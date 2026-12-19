import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/core/features/feature_flags.dart';
import 'package:jazlah/features/charity/data/charity_repository.dart';
import 'package:jazlah/features/charity/presentation/charity_providers.dart';
import 'package:jazlah/features/charity/presentation/charity_screens.dart';
import 'package:jazlah/features/payment/domain/payment_method.dart';
import 'package:jazlah/features/payment/presentation/payment_providers.dart';
import 'package:jazlah/features/wallet/presentation/wallet_providers.dart';

import '../../helpers/golden_fonts.dart';
import '../../helpers/pump_screen.dart';

void main() {
  setUpAll(loadGoldenFonts);

  for (final lang in ['ar', 'en']) {
    testWidgets(
      'charity intention with the wallet ($lang)',
      // Text rasterises differently per OS: the goldens are made and checked on Linux (CI).
      skip: !Platform.isLinux,
      (t) async {
        final repo = MockCharityRepository(now: () => DateTime.utc(2026, 12, 14, 9), delay: Duration.zero);
        final open = (await repo.openSacrifices()).first;
        await t.pumpScreen(
          CharityIntentionScreen(choice: CharityChoice(open, 1)),
          overrides: [
            charityRepositoryProvider.overrideWithValue(repo),
            paymentMethodsProvider.overrideWith(
              (ref, _) async => const PaymentMethods(options: [PaymentMethodOption(method: PaymentMethodCode.mada)]),
            ),
            walletBalanceProvider.overrideWith((_) async => 200000),
          ],
          flags: const {Feature.charity, Feature.wallet},
          prefs: {'locale': lang},
        );
        await t.pumpAndSettle();
        expect(find.textContaining(lang == 'ar' ? 'رصيد محفظتك' : 'wallet balance'), findsOneWidget);
        await expectLater(find.byType(MaterialApp), matchesGoldenFile('goldens/charity_intention_wallet_$lang.png'));
      },
    );
  }
}
