//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// `customer` (about an order), `vendor` (a store’s offers) or `platform` (Jazlah).
enum StoryAuthorType {
          /// `customer` (about an order), `vendor` (a store’s offers) or `platform` (Jazlah).
      @JsonValue(r'customer')
      customer(r'customer'),
          /// `customer` (about an order), `vendor` (a store’s offers) or `platform` (Jazlah).
      @JsonValue(r'vendor')
      vendor(r'vendor'),
          /// `customer` (about an order), `vendor` (a store’s offers) or `platform` (Jazlah).
      @JsonValue(r'platform')
      platform(r'platform'),
          /// `customer` (about an order), `vendor` (a store’s offers) or `platform` (Jazlah).
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const StoryAuthorType(this.value);

  final String value;

  @override
  String toString() => value;
}
