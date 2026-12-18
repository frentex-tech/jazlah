//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'adjust_points_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdjustPointsDto {
  /// Returns a new [AdjustPointsDto] instance.
  AdjustPointsDto({

    required  this.type,

    required  this.points,

    required  this.reason,
  });

      /// `credit` adds, `debit` takes (POINTS_INSUFFICIENT beyond the balance).
  @JsonKey(
    
    name: r'type',
    required: true,
    includeIfNull: false,
  unknownEnumValue: AdjustPointsDtoTypeEnum.unknownDefaultOpenApi,
  )


  final AdjustPointsDtoTypeEnum type;



      /// How many points, 1 to 1000000.
          // minimum: 1
          // maximum: 1000000
  @JsonKey(
    
    name: r'points',
    required: true,
    includeIfNull: false,
  )


  final int points;



      /// Why, kept in the audit log and shown in the history; 3 to 500 characters.
  @JsonKey(
    
    name: r'reason',
    required: true,
    includeIfNull: false,
  )


  final String reason;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdjustPointsDto &&
      other.type == type &&
      other.points == points &&
      other.reason == reason;

    @override
    int get hashCode =>
        type.hashCode +
        points.hashCode +
        reason.hashCode;

  factory AdjustPointsDto.fromJson(Map<String, dynamic> json) => _$AdjustPointsDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdjustPointsDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// `credit` adds, `debit` takes (POINTS_INSUFFICIENT beyond the balance).
enum AdjustPointsDtoTypeEnum {
    /// `credit` adds, `debit` takes (POINTS_INSUFFICIENT beyond the balance).
@JsonValue(r'credit')
credit(r'credit'),
    /// `credit` adds, `debit` takes (POINTS_INSUFFICIENT beyond the balance).
@JsonValue(r'debit')
debit(r'debit'),
    /// `credit` adds, `debit` takes (POINTS_INSUFFICIENT beyond the balance).
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const AdjustPointsDtoTypeEnum(this.value);

final String value;

@override
String toString() => value;
}


