//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'cooking_job_kpis_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CookingJobKpisResponseDto {
  /// Returns a new [CookingJobKpisResponseDto] instance.
  CookingJobKpisResponseDto({

    required  this.unassigned,

    required  this.meatPreparing,

    required  this.atKitchen,

    required  this.readyForPickup,
  });

      /// Jobs `unassigned` (بانتظار الإسناد).
  @JsonKey(
    
    name: r'unassigned',
    required: true,
    includeIfNull: false,
  )


  final int unassigned;



      /// Jobs `assigned` or `meat_preparing`.
  @JsonKey(
    
    name: r'meatPreparing',
    required: true,
    includeIfNull: false,
  )


  final int meatPreparing;



      /// Jobs `meat_sent`, `received` or `cooking`.
  @JsonKey(
    
    name: r'atKitchen',
    required: true,
    includeIfNull: false,
  )


  final int atKitchen;



      /// Jobs `ready`.
  @JsonKey(
    
    name: r'readyForPickup',
    required: true,
    includeIfNull: false,
  )


  final int readyForPickup;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CookingJobKpisResponseDto &&
      other.unassigned == unassigned &&
      other.meatPreparing == meatPreparing &&
      other.atKitchen == atKitchen &&
      other.readyForPickup == readyForPickup;

    @override
    int get hashCode =>
        unassigned.hashCode +
        meatPreparing.hashCode +
        atKitchen.hashCode +
        readyForPickup.hashCode;

  factory CookingJobKpisResponseDto.fromJson(Map<String, dynamic> json) => _$CookingJobKpisResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CookingJobKpisResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

