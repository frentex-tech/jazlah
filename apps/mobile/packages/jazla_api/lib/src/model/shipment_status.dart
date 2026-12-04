//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Current status.
enum ShipmentStatus {
          /// Current status.
      @JsonValue(r'created')
      created(r'created'),
          /// Current status.
      @JsonValue(r'assigned')
      assigned(r'assigned'),
          /// Current status.
      @JsonValue(r'picked_up')
      pickedUp(r'picked_up'),
          /// Current status.
      @JsonValue(r'in_transit')
      inTransit(r'in_transit'),
          /// Current status.
      @JsonValue(r'delivered')
      delivered(r'delivered'),
          /// Current status.
      @JsonValue(r'failed')
      failed(r'failed'),
          /// Current status.
      @JsonValue(r'cancelled')
      cancelled(r'cancelled'),
          /// Current status.
      @JsonValue(r'returned')
      returned(r'returned'),
          /// Current status.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const ShipmentStatus(this.value);

  final String value;

  @override
  String toString() => value;
}
