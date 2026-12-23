//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// Where booking stands now: `closed` (inactive, not yet open, or ended), `early` or `direct`; computed on every read.
enum AdhaPhase {
          /// Where booking stands now: `closed` (inactive, not yet open, or ended), `early` or `direct`; computed on every read.
      @JsonValue(r'closed')
      closed(r'closed'),
          /// Where booking stands now: `closed` (inactive, not yet open, or ended), `early` or `direct`; computed on every read.
      @JsonValue(r'early')
      early(r'early'),
          /// Where booking stands now: `closed` (inactive, not yet open, or ended), `early` or `direct`; computed on every read.
      @JsonValue(r'direct')
      direct(r'direct'),
          /// Where booking stands now: `closed` (inactive, not yet open, or ended), `early` or `direct`; computed on every read.
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const AdhaPhase(this.value);

  final String value;

  @override
  String toString() => value;
}
