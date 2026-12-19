//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// `product` or `store`.
enum StoryLinkKind {
          /// `product` or `store`.
      @JsonValue(r'product')
      product(r'product'),
          /// `product` or `store`.
      @JsonValue(r'store')
      store(r'store'),
          /// `product` or `store`.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const StoryLinkKind(this.value);

  final String value;

  @override
  String toString() => value;
}
