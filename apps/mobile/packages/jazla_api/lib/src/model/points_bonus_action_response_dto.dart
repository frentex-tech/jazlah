//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'points_bonus_action_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PointsBonusActionResponseDto {
  /// Returns a new [PointsBonusActionResponseDto] instance.
  PointsBonusActionResponseDto({

    required  this.action,

    required  this.points,
  });

      /// The action.
  @JsonKey(
    
    name: r'action',
    required: true,
    includeIfNull: false,
  unknownEnumValue: PointsBonusActionResponseDtoActionEnum.unknownDefaultOpenApi,
  )


  final PointsBonusActionResponseDtoActionEnum action;



      /// The points it earns; 0 when the admin turned it off.
  @JsonKey(
    
    name: r'points',
    required: true,
    includeIfNull: false,
  )


  final int points;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PointsBonusActionResponseDto &&
      other.action == action &&
      other.points == points;

    @override
    int get hashCode =>
        action.hashCode +
        points.hashCode;

  factory PointsBonusActionResponseDto.fromJson(Map<String, dynamic> json) => _$PointsBonusActionResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PointsBonusActionResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// The action.
enum PointsBonusActionResponseDtoActionEnum {
    /// The action.
@JsonValue(r'story_published')
storyPublished(r'story_published'),
    /// The action.
@JsonValue(r'rating')
rating(r'rating'),
    /// The action.
@JsonValue(r'referral')
referral(r'referral'),
    /// The action.
@JsonValue(r'charity_contribution')
charityContribution(r'charity_contribution'),
    /// The action.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const PointsBonusActionResponseDtoActionEnum(this.value);

final String value;

@override
String toString() => value;
}


