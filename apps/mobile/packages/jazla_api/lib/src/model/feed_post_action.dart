//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// What may be done now: `restore` while removed, else `remove`.
enum FeedPostAction {
          /// What may be done now: `restore` while removed, else `remove`.
      @JsonValue(r'remove')
      remove(r'remove'),
          /// What may be done now: `restore` while removed, else `remove`.
      @JsonValue(r'restore')
      restore(r'restore'),
          /// What may be done now: `restore` while removed, else `remove`.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const FeedPostAction(this.value);

  final String value;

  @override
  String toString() => value;
}
