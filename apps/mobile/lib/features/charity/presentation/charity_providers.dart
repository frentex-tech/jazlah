import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/features/charity/data/charity_repository.dart';
import 'package:jazlah/features/charity/domain/charity.dart';

/// USE_MOCKS for Sahm Al-Khair (a seam for tests).
final charityMocksProvider = Provider<bool>((ref) => Env.useMocks);

/// The mock in mock builds, the API's (CHR-API #497) otherwise.
final charityRepositoryProvider = Provider<CharityRepository>((ref) {
  ref.watch(accountDataClearedProvider);
  return ref.watch(charityMocksProvider) ? MockCharityRepository() : ApiCharityRepository(ref.watch(apiProvider));
});

/// The open batches; the first one is the card on top.
final FutureProvider<List<CharitySacrifice>> openSacrificesProvider =
    FutureProvider.autoDispose<List<CharitySacrifice>>(
      (ref) => ref.watch(charityRepositoryProvider).openSacrifices(),
      retry: (_, _) => null,
    );

/// «أثركم هذا الشهر»; the section hides when it can't be read.
final FutureProvider<CharityStats> charityStatsProvider = FutureProvider.autoDispose<CharityStats>(
  (ref) => ref.watch(charityRepositoryProvider).stats(),
  retry: (_, _) => null,
);

final FutureProvider<List<Contribution>> myContributionsProvider = FutureProvider.autoDispose<List<Contribution>>(
  (ref) => ref.watch(charityRepositoryProvider).mine(),
  retry: (_, _) => null,
);
