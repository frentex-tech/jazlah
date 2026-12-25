//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Why (§3.5); the app shows its label to the owner.
enum FeedPostRemovalReason {
          /// Why (§3.5); the app shows its label to the owner.
      @JsonValue(r'prohibited_item')
      prohibitedItem(r'prohibited_item'),
          /// Why (§3.5); the app shows its label to the owner.
      @JsonValue(r'misleading')
      misleading(r'misleading'),
          /// Why (§3.5); the app shows its label to the owner.
      @JsonValue(r'offensive_content')
      offensiveContent(r'offensive_content'),
          /// Why (§3.5); the app shows its label to the owner.
      @JsonValue(r'fraud')
      fraud(r'fraud'),
          /// Why (§3.5); the app shows its label to the owner.
      @JsonValue(r'duplicate')
      duplicate(r'duplicate'),
          /// Why (§3.5); the app shows its label to the owner.
      @JsonValue(r'other')
      other(r'other'),
          /// Why (§3.5); the app shows its label to the owner.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const FeedPostRemovalReason(this.value);

  final String value;

  @override
  String toString() => value;
}
