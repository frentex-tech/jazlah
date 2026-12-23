import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:jazlah/app/providers.dart';
import 'package:jazlah/core/config/env.dart';
import 'package:jazlah/features/cooking/data/cooking_repository.dart';
import 'package:jazlah/features/cooking/domain/cooking.dart';

/// USE_MOCKS for the kitchens (a seam for tests).
final cookingMocksProvider = Provider<bool>((ref) => Env.useMocks);

/// The mock in mock builds, the API's (KIT-API-1 #126) otherwise.
final cookingRepositoryProvider = Provider<CookingRepository>(
  (ref) => ref.watch(cookingMocksProvider) ? MockCookingRepository() : ApiCookingRepository(ref.watch(apiProvider)),
);

/// The dish chips of «الأطباق الجاهزة».
final FutureProvider<List<Dish>> dishesProvider = FutureProvider.autoDispose<List<Dish>>(
  (ref) => ref.watch(cookingRepositoryProvider).dishes(),
  retry: (_, _) => null,
);
