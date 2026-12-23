import 'package:jazlah/features/catalog/data/mock_catalog_repository.dart';
import 'package:jazlah/features/cooking/domain/cooking.dart';

/// The dishes of the cooked products (`GET /v1/public/dishes`, KIT #126 §5.5): the chips of «الأطباق الجاهزة».
// ignore: one_member_abstracts, a repository port like the others (mock and API).
abstract interface class CookingRepository {
  Future<List<Dish>> dishes();
}

class ApiCookingRepository implements CookingRepository {
  // shortcut: no `publicListDishes` on the generated client until it is regenerated from #126; the screen shows its
  // error state meanwhile (only reachable with `kitchens` on). Map `{items:[{id,name,servesPeople}]}` then.
  @override
  Future<List<Dish>> dishes() => throw UnimplementedError('GET /v1/public/dishes (#126)');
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
