//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// The buttons to show, in this order; no-ops are left out.
enum FeedListingAction {
          /// The buttons to show, in this order; no-ops are left out.
      @JsonValue(r'edit')
      edit(r'edit'),
          /// The buttons to show, in this order; no-ops are left out.
      @JsonValue(r'pause')
      pause(r'pause'),
          /// The buttons to show, in this order; no-ops are left out.
      @JsonValue(r'resume')
      resume(r'resume'),
          /// The buttons to show, in this order; no-ops are left out.
      @JsonValue(r'renew')
      renew(r'renew'),
          /// The buttons to show, in this order; no-ops are left out.
      @JsonValue(r'delete')
      delete(r'delete'),
          /// The buttons to show, in this order; no-ops are left out.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const FeedListingAction(this.value);

  final String value;

  @override
  String toString() => value;
}
