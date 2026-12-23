/// Cooking through Jazlah's contracted kitchens (KIT, docs/contracts/v11-part3/kitchens.md). Money is integer
/// halalas, VAT included; the app shows what the API sends and prices only the line, as the server does.
library;

import 'package:jazlah/features/catalog/domain/catalog.dart';

/// A dish a kitchen cooks (`GET /v1/public/dishes`, and `dish` on a cooked product).
class Dish {
  const Dish({required this.id, required this.name});

  final String id;
  final LocalizedText name;
}

/// «اطبخها لي» on a Jazlah carcass: the dish and its extra, per unit (× quantity, contract §4).
class CookOption {
  const CookOption({required this.dishId, required this.name, required this.extraHalalas, this.servesPeople});

  final String dishId;
  final LocalizedText name;
  final int extraHalalas;
  final int? servesPeople;
}

/// The earliest day a cooked line can be delivered (`cookAvailability`); [sameDayCutoff] is Riyadh "HH:mm" or null.
class CookAvailability {
  const CookAvailability({required this.earliestDate, this.sameDayCutoff});

  /// A Riyadh calendar day, `yyyy-MM-dd`.
  final String earliestDate;
  final String? sameDayCutoff;
}

/// The five customer stages of a cooking order (`cookingJob.stage`, contract §3.2).
enum CookingStage { preparing, atKitchen, cooking, ready, onTheWay, cancelled }

/// The API's `stage` value; null for one the app does not know.
CookingStage? cookingStageFrom(String? value) => switch (value) {
  'preparing' => CookingStage.preparing,
  'at_kitchen' => CookingStage.atKitchen,
  'cooking' => CookingStage.cooking,
  'ready' => CookingStage.ready,
  'on_the_way' => CookingStage.onTheWay,
  'cancelled' => CookingStage.cancelled,
  _ => null,
};

class CookingStep {
  const CookingStep(this.stage, this.at);

  final CookingStage stage;

  /// Null until the stage is reached.
  final DateTime? at;
}

/// `cookingJob` on the customer order: null when the order has no cooking or `kitchens` is off.
class CookingJob {
  const CookingJob({required this.stage, required this.stages, this.kitchenName, this.dueAt});

  final CookingStage stage;
  final List<CookingStep> stages;

  /// Null while no kitchen is assigned.
  final LocalizedText? kitchenName;
  final DateTime? dueAt;
}
