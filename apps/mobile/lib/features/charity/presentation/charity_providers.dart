import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/features/charity/data/charity_repository.dart';
import 'package:jazlah/features/charity/domain/charity.dart';

/// USE_MOCKS for Sahm Al-Khair (a seam for tests).
final charityMocksProvider = Provider<bool>((ref) => Env.useMocks);

/// The mock in mock builds; pending on the API until the typed client has CHR-API (#497).
final charityRepositoryProvider = Provider<CharityRepository>((ref) {
  ref.watch(accountDataClearedProvider);
  return ref.watch(charityMocksProvider) ? MockCharityRepository() : const PendingCharityRepository();
});

/// The open batches; the first one is the card on top.
final FutureProvider<List<CharitySacrifice>> openSacrificesProvider =
    FutureProvider.autoDispose<List<CharitySacrifice>>(
      (ref) => ref.watch(charityRepositoryProvider).openSacrifices(),
      retry: (_, _) => null,
    );

final FutureProvider<List<Contribution>> myContributionsProvider = FutureProvider.autoDispose<List<Contribution>>(
  (ref) => ref.watch(charityRepositoryProvider).mine(),
  retry: (_, _) => null,
);
