//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// `self`, or `on_behalf` of the person in `onBehalfOf`.
enum CharityIntention {
          /// `self`, or `on_behalf` of the person in `onBehalfOf`.
      @JsonValue(r'self')
      self(r'self'),
          /// `self`, or `on_behalf` of the person in `onBehalfOf`.
      @JsonValue(r'on_behalf')
      onBehalf(r'on_behalf'),
          /// `self`, or `on_behalf` of the person in `onBehalfOf`.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const CharityIntention(this.value);

  final String value;

  @override
  String toString() => value;
}
