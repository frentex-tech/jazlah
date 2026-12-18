import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/features/charity/data/charity_repository.dart';
import 'package:jazlah/features/charity/domain/charity.dart';

/// USE_MOCKS for Sahm Al-Khair (a seam for tests).
final charityMocksProvider = Provider<bool>((ref) => Env.useMocks);

/// The mock in mock builds; pending on the API until CHR-API-1's contract.
final charityRepositoryProvider = Provider<CharityRepository>((ref) {
  ref.watch(accountDataClearedProvider);
  return ref.watch(charityMocksProvider) ? MockCharityRepository() : const PendingCharityRepository();
});

final FutureProvider<CharityHome> charityHomeProvider = FutureProvider.autoDispose<CharityHome>(
  (ref) => ref.watch(charityRepositoryProvider).home(),
  retry: (_, _) => null,
);

final FutureProvider<MyContributions> myContributionsProvider = FutureProvider.autoDispose<MyContributions>(
  (ref) => ref.watch(charityRepositoryProvider).mine(),
  retry: (_, _) => null,
);
