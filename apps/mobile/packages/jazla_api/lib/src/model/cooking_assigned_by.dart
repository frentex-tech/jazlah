//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Who gave it its kitchen: `auto` (on confirmation) or `admin`; null while unassigned.
enum CookingAssignedBy {
          /// Who gave it its kitchen: `auto` (on confirmation) or `admin`; null while unassigned.
      @JsonValue(r'auto')
      auto(r'auto'),
          /// Who gave it its kitchen: `auto` (on confirmation) or `admin`; null while unassigned.
      @JsonValue(r'admin')
      admin(r'admin'),
          /// Who gave it its kitchen: `auto` (on confirmation) or `admin`; null while unassigned.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const CookingAssignedBy(this.value);

  final String value;

  @override
  String toString() => value;
}
