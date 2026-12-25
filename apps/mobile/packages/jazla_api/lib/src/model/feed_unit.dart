//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// The unit: `bale`, `ton`, `kg` or `bag`.
enum FeedUnit {
          /// The unit: `bale`, `ton`, `kg` or `bag`.
      @JsonValue(r'bale')
      bale(r'bale'),
          /// The unit: `bale`, `ton`, `kg` or `bag`.
      @JsonValue(r'ton')
      ton(r'ton'),
          /// The unit: `bale`, `ton`, `kg` or `bag`.
      @JsonValue(r'kg')
      kg(r'kg'),
          /// The unit: `bale`, `ton`, `kg` or `bag`.
      @JsonValue(r'bag')
      bag(r'bag'),
          /// The unit: `bale`, `ton`, `kg` or `bag`.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const FeedUnit(this.value);

  final String value;

  @override
  String toString() => value;
}
