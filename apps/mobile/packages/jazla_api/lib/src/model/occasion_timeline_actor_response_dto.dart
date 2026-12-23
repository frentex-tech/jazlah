//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/occasion_actor_type.dart';
import 'package:json_annotation/json_annotation.dart';

part 'occasion_timeline_actor_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionTimelineActorResponseDto {
  /// Returns a new [OccasionTimelineActorResponseDto] instance.
  OccasionTimelineActorResponseDto({

    required  this.type,

    required  this.name,
  });

      /// `customer`, `admin` or `system`.
  @JsonKey(
    
    name: r'type',
    required: true,
    includeIfNull: false,
  unknownEnumValue: OccasionActorType.unknownDefaultOpenApi,
  )


  final OccasionActorType type;



      /// The customer’s or staff member’s name; null for the system or one without a name.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: true,
  )


  final String? name;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionTimelineActorResponseDto &&
      other.type == type &&
      other.name == name;

    @override
    int get hashCode =>
        type.hashCode +
        (name == null ? 0 : name.hashCode);

  factory OccasionTimelineActorResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionTimelineActorResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionTimelineActorResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

