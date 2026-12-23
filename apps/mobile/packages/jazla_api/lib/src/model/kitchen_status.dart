//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// `paused`: the kitchen takes no new jobs, and keeps working on those it has.
enum KitchenStatus {
          /// `paused`: the kitchen takes no new jobs, and keeps working on those it has.
      @JsonValue(r'active')
      active(r'active'),
          /// `paused`: the kitchen takes no new jobs, and keeps working on those it has.
      @JsonValue(r'paused')
      paused(r'paused'),
          /// `paused`: the kitchen takes no new jobs, and keeps working on those it has.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const KitchenStatus(this.value);

  final String value;

  @override
  String toString() => value;
}
