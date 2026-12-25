//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// The buttons to show, in this order: `edit`, `close` while open; none after.
enum FeedBuyRequestAction {
          /// The buttons to show, in this order: `edit`, `close` while open; none after.
      @JsonValue(r'edit')
      edit(r'edit'),
          /// The buttons to show, in this order: `edit`, `close` while open; none after.
      @JsonValue(r'close')
      close(r'close'),
          /// The buttons to show, in this order: `edit`, `close` while open; none after.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const FeedBuyRequestAction(this.value);

  final String value;

  @override
  String toString() => value;
}
