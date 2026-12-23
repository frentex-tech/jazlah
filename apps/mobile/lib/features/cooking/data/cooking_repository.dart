import 'package:jazla_api/jazla_api.dart';

import 'package:jazlah/core/errors/api_error.dart';
import 'package:jazlah/features/catalog/data/mock_catalog_repository.dart';
import 'package:jazlah/features/catalog/domain/catalog.dart';
import 'package:jazlah/features/cooking/domain/cooking.dart';

/// The dishes of the cooked products (`GET /v1/public/dishes`, KIT #126 §5.5): the chips of «الأطباق الجاهزة».
// ignore: one_member_abstracts, a repository port like the others (mock and API).
abstract interface class CookingRepository {
  Future<List<Dish>> dishes();
}

class ApiCookingRepository implements CookingRepository {
  ApiCookingRepository(this._api);

  final JazlaApi _api;

  @override
  Future<List<Dish>> dishes() async {
    try {
      return [
        for (final d in (await _api.getPublicCatalogApi().publicListDishes()).data!.items)
          Dish(id: d.id, name: LocalizedText(d.name.ar, d.name.en)),
      ];
    } catch (e) {
      throw ApiError.from(e);
    }
  }
}

/// The mock catalog's dishes, for USE_MOCKS and tests.
class MockCookingRepository implements CookingRepository {
  MockCookingRepository({this.items = MockCatalogRepository.dishes, this.delay = const Duration(milliseconds: 400)});

  final List<Dish> items;
  final Duration delay;

  @override
  Future<List<Dish>> dishes() async {
    if (delay > Duration.zero) await Future<void>.delayed(delay);
    return items;
  }
}
