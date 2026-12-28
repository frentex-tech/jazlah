//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Where the order came from (animals.md D2): `animal` for a reserved animal’s slaughter order, `occasion` for an occasion request’s order (also with a linked animal), otherwise `cart`. Always sent by the API; optional in the schema only so clients built before it still compile.
enum OrderSource {
          /// Where the order came from (animals.md D2): `animal` for a reserved animal’s slaughter order, `occasion` for an occasion request’s order (also with a linked animal), otherwise `cart`. Always sent by the API; optional in the schema only so clients built before it still compile.
      @JsonValue(r'cart')
      cart(r'cart'),
          /// Where the order came from (animals.md D2): `animal` for a reserved animal’s slaughter order, `occasion` for an occasion request’s order (also with a linked animal), otherwise `cart`. Always sent by the API; optional in the schema only so clients built before it still compile.
      @JsonValue(r'occasion')
      occasion(r'occasion'),
          /// Where the order came from (animals.md D2): `animal` for a reserved animal’s slaughter order, `occasion` for an occasion request’s order (also with a linked animal), otherwise `cart`. Always sent by the API; optional in the schema only so clients built before it still compile.
      @JsonValue(r'animal')
      animal(r'animal'),
          /// Where the order came from (animals.md D2): `animal` for a reserved animal’s slaughter order, `occasion` for an occasion request’s order (also with a linked animal), otherwise `cart`. Always sent by the API; optional in the schema only so clients built before it still compile.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const OrderSource(this.value);

  final String value;

  @override
  String toString() => value;
}
