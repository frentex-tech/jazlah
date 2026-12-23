//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'cooking_job_timestamps_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CookingJobTimestampsResponseDto {
  /// Returns a new [CookingJobTimestampsResponseDto] instance.
  CookingJobTimestampsResponseDto({

    required  this.assignedAt,

    required  this.meatPreparingAt,

    required  this.meatSentAt,

    required  this.meatReceivedAt,

    required  this.cookingAt,

    required  this.readyAt,

    required  this.pickedUpAt,

    required  this.deliveredAt,

    required  this.cancelledAt,
  });

      /// When a kitchen was (last) given the job (UTC); null until then.
  @JsonKey(
    
    name: r'assignedAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? assignedAt;



      /// When the order moved to preparing (Jazlah prepares the meat) (UTC); null until then.
  @JsonKey(
    
    name: r'meatPreparingAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? meatPreparingAt;



      /// When Jazlah sent the meat to the kitchen (UTC); null until then.
  @JsonKey(
    
    name: r'meatSentAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? meatSentAt;



      /// When the kitchen received the meat (UTC); null until then.
  @JsonKey(
    
    name: r'meatReceivedAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? meatReceivedAt;



      /// When the kitchen started cooking (UTC); null until then.
  @JsonKey(
    
    name: r'cookingAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? cookingAt;



      /// When the kitchen marked it ready (UTC); null until then.
  @JsonKey(
    
    name: r'readyAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? readyAt;



      /// When the courier picked it up (UTC); null until then.
  @JsonKey(
    
    name: r'pickedUpAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? pickedUpAt;



      /// When the order was delivered (UTC); null until then.
  @JsonKey(
    
    name: r'deliveredAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? deliveredAt;



      /// When the job was cancelled with its order (UTC); null until then.
  @JsonKey(
    
    name: r'cancelledAt',
    required: true,
    includeIfNull: true,
  )


  final DateTime? cancelledAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CookingJobTimestampsResponseDto &&
      other.assignedAt == assignedAt &&
      other.meatPreparingAt == meatPreparingAt &&
      other.meatSentAt == meatSentAt &&
      other.meatReceivedAt == meatReceivedAt &&
      other.cookingAt == cookingAt &&
      other.readyAt == readyAt &&
      other.pickedUpAt == pickedUpAt &&
      other.deliveredAt == deliveredAt &&
      other.cancelledAt == cancelledAt;

    @override
    int get hashCode =>
        (assignedAt == null ? 0 : assignedAt.hashCode) +
        (meatPreparingAt == null ? 0 : meatPreparingAt.hashCode) +
        (meatSentAt == null ? 0 : meatSentAt.hashCode) +
        (meatReceivedAt == null ? 0 : meatReceivedAt.hashCode) +
        (cookingAt == null ? 0 : cookingAt.hashCode) +
        (readyAt == null ? 0 : readyAt.hashCode) +
        (pickedUpAt == null ? 0 : pickedUpAt.hashCode) +
        (deliveredAt == null ? 0 : deliveredAt.hashCode) +
        (cancelledAt == null ? 0 : cancelledAt.hashCode);

  factory CookingJobTimestampsResponseDto.fromJson(Map<String, dynamic> json) => _$CookingJobTimestampsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CookingJobTimestampsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

