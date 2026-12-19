//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

/// The tier now: `silver` from 0, `gold` and `platinum` from the admin’s thresholds, on points earned in the last 12 months (expired ones count, points taken back with a returned order do not).
enum LoyaltyTier {
          /// The tier now: `silver` from 0, `gold` and `platinum` from the admin’s thresholds, on points earned in the last 12 months (expired ones count, points taken back with a returned order do not).
      @JsonValue(r'silver')
      silver(r'silver'),
          /// The tier now: `silver` from 0, `gold` and `platinum` from the admin’s thresholds, on points earned in the last 12 months (expired ones count, points taken back with a returned order do not).
      @JsonValue(r'gold')
      gold(r'gold'),
          /// The tier now: `silver` from 0, `gold` and `platinum` from the admin’s thresholds, on points earned in the last 12 months (expired ones count, points taken back with a returned order do not).
      @JsonValue(r'platinum')
      platinum(r'platinum'),
          /// The tier now: `silver` from 0, `gold` and `platinum` from the admin’s thresholds, on points earned in the last 12 months (expired ones count, points taken back with a returned order do not).
      @JsonValue(r'unknown_default_open_api')
      unknownDefaultOpenApi(r'unknown_default_open_api');

  const LoyaltyTier(this.value);

  final String value;

  @override
  String toString() => value;
}
