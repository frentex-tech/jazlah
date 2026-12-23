//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// The board column (جديد، قيد الطبخ، جاهز، تم التسليم); null for a cancelled job, which shows only under «المنتهية».
enum KitchenBoardColumn {
          /// The board column (جديد، قيد الطبخ، جاهز، تم التسليم); null for a cancelled job, which shows only under «المنتهية».
      @JsonValue(r'new')
      new_(r'new'),
          /// The board column (جديد، قيد الطبخ، جاهز، تم التسليم); null for a cancelled job, which shows only under «المنتهية».
      @JsonValue(r'cooking')
      cooking(r'cooking'),
          /// The board column (جديد، قيد الطبخ، جاهز، تم التسليم); null for a cancelled job, which shows only under «المنتهية».
      @JsonValue(r'ready')
      ready(r'ready'),
          /// The board column (جديد، قيد الطبخ، جاهز، تم التسليم); null for a cancelled job, which shows only under «المنتهية».
      @JsonValue(r'handed_over')
      handedOver(r'handed_over'),
          /// The board column (جديد، قيد الطبخ، جاهز، تم التسليم); null for a cancelled job, which shows only under «المنتهية».
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const KitchenBoardColumn(this.value);

  final String value;

  @override
  String toString() => value;
}
