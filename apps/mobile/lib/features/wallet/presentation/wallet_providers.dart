import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_riverpod/misc.dart' show FutureProviderFamily;
import 'package:jazla_api/jazla_api.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/features/checkout/data/order_repository.dart';
import 'package:jazlah/features/checkout/presentation/checkout_providers.dart';
import 'package:jazlah/features/wallet/data/wallet_repository.dart';

/// The API's wallet, or the mock order server's with USE_MOCKS (the same balance checkout spends).
final walletRepositoryProvider = Provider<WalletRepository>((ref) {
  final orders = ref.watch(orderRepositoryProvider);
  return orders is MockOrderRepository
      ? MockWalletRepository(orders.wallet)
      : ApiWalletRepository(ref.watch(apiProvider));
});

final FutureProvider<int> walletBalanceProvider = FutureProvider.autoDispose<int>((ref) {
  ref.watch(accountDataClearedProvider);
  return ref.watch(walletRepositoryProvider).balance();
}, retry: (_, _) => null);

final FutureProviderFamily<WalletTransactionPageResponseDto, String?> walletPageProvider = FutureProvider.autoDispose
    .family<WalletTransactionPageResponseDto, String?>((ref, cursor) {
      ref.watch(accountDataClearedProvider);
      return ref.watch(walletRepositoryProvider).history(cursor: cursor);
    }, retry: (_, _) => null);
