//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:jazla_api/src/model/kitchen_status.dart';
import 'package:json_annotation/json_annotation.dart';

part 'cooking_job_candidate_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CookingJobCandidateResponseDto {
  /// Returns a new [CookingJobCandidateResponseDto] instance.
  CookingJobCandidateResponseDto({

    required  this.kitchenId,

    required  this.name,

    required  this.status,

    required  this.remaining,

    required  this.servesZone,

    required  this.cooksDishes,

    required  this.distanceKm,

    required  this.available,
  });

      /// The kitchen (UUID): send it as `kitchenId` to assign.
  @JsonKey(
    
    name: r'kitchenId',
    required: true,
    includeIfNull: false,
  )


  final String kitchenId;



      /// The kitchen name in Arabic and English.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;



      /// The kitchen’s status; a paused one takes no new job.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: KitchenStatus.unknownDefaultOpenApi,
  )


  final KitchenStatus status;



      /// Capacity left on the job’s day: daily capacity less what is booked.
  @JsonKey(
    
    name: r'remaining',
    required: true,
    includeIfNull: false,
  )


  final int remaining;



      /// Whether it serves the zone of the delivery address.
  @JsonKey(
    
    name: r'servesZone',
    required: true,
    includeIfNull: false,
  )


  final bool servesZone;



      /// Whether it cooks every dish of the job.
  @JsonKey(
    
    name: r'cooksDishes',
    required: true,
    includeIfNull: false,
  )


  final bool cooksDishes;



      /// Straight-line distance from the kitchen to the delivery address, in km; null without an address point.
  @JsonKey(
    
    name: r'distanceKm',
    required: true,
    includeIfNull: true,
  )


  final num? distanceKm;



      /// True when it can take the job now: `active`, `servesZone`, `cooksDishes` and `remaining` at least the job’s quantity.
  @JsonKey(
    
    name: r'available',
    required: true,
    includeIfNull: false,
  )


  final bool available;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CookingJobCandidateResponseDto &&
      other.kitchenId == kitchenId &&
      other.name == name &&
      other.status == status &&
      other.remaining == remaining &&
      other.servesZone == servesZone &&
      other.cooksDishes == cooksDishes &&
      other.distanceKm == distanceKm &&
      other.available == available;

    @override
    int get hashCode =>
        kitchenId.hashCode +
        name.hashCode +
        status.hashCode +
        remaining.hashCode +
        servesZone.hashCode +
        cooksDishes.hashCode +
        (distanceKm == null ? 0 : distanceKm.hashCode) +
        available.hashCode;

  factory CookingJobCandidateResponseDto.fromJson(Map<String, dynamic> json) => _$CookingJobCandidateResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CookingJobCandidateResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

