import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/core/storage/prefs.dart';
import 'package:jazlah/features/auth/data/auth_repository.dart';
import 'package:jazlah/features/auth/presentation/session_controller.dart';
import 'package:jazlah/features/checkout/data/api_order_repository.dart';
import 'package:jazlah/features/checkout/presentation/checkout_providers.dart';
import 'package:jazlah/features/orders/data/order_socket.dart';
import 'package:jazlah/features/orders/presentation/orders_providers.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../../helpers/fakes.dart';

/// The realtime port's session rule (ORD-API-3): one socket while the customer is
/// signed in — never while they are not — disposed with the session, so a logout or an
/// account switch leaves no connection and no listener of the old identity behind.
void main() {
  // A language already chosen, so sign-in reads no profile: the test opens no socket of
  // its own and builds no HTTP client.
  Future<ProviderContainer> container(MemoryTokens tokens) async {
    SharedPreferences.setMockInitialValues({'locale': 'ar'});
    final p = await Prefs.load();
    final c = ProviderContainer(
      overrides: [
        envProvider.overrideWithValue(const Env(Flavor.dev)),
        prefsProvider.overrideWithValue(p),
        tokenStorageProvider.overrideWithValue(tokens),
        authRepositoryProvider.overrideWithValue(MockAuthRepository(tokens)),
        // A real build's repository, so the provider takes the socket path, not the mock's.
        orderRepositoryProvider.overrideWith((ref) => ApiOrderRepository(ref.watch(apiProvider))),
      ],
    );
    addTearDown(c.dispose);
    c.read(sessionProvider);
    await c.pump(); // finish session restoration before an explicit sign-in
    return c;
  }

  test('the socket follows the session: none while signed out, one per sign-in, disposed with it', () async {
    final c = await container(MemoryTokens());
    expect(c.read(orderRealtimeProvider), isNull); // restored as signed out: nothing connects

    final tokens = MemoryTokens();
    final signed = await container(tokens);
    await signed.read(sessionProvider.notifier).signedIn();
    final read = signed.read(orderRealtimeProvider);
    expect(read, isA<OrderSocket>());
    final socket = read! as OrderSocket;
    expect(socket.isDisposed, isFalse); // no tokens: it connects to nothing

    // Sign-out ends the socket with the session; a later sign-in opens a fresh one.
    await signed.read(sessionProvider.notifier).signOut();
    expect(signed.read(orderRealtimeProvider), isNull);
    expect(socket.isDisposed, isTrue);

    await signed.read(sessionProvider.notifier).signedIn();
    final reopened = signed.read(orderRealtimeProvider);
    expect(reopened, isA<OrderSocket>());
    expect(identical(reopened, socket), isFalse);
  });
}
