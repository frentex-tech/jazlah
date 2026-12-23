//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'cooking_jobs_no_kitchen_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CookingJobsNoKitchenResponseDto {
  /// Returns a new [CookingJobsNoKitchenResponseDto] instance.
  CookingJobsNoKitchenResponseDto({

    required  this.count,

    required  this.assignBy,
  });

      /// The `unassigned` jobs of `date` that have no available kitchen right now; 0: hide the banner.
  @JsonKey(
    
    name: r'count',
    required: true,
    includeIfNull: false,
  )


  final int count;



      /// The earliest `assignBy` among them (UTC); null when `count` is 0.
  @JsonKey(
    
    name: r'assignBy',
    required: true,
    includeIfNull: true,
  )


  final DateTime? assignBy;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CookingJobsNoKitchenResponseDto &&
      other.count == count &&
      other.assignBy == assignBy;

    @override
    int get hashCode =>
        count.hashCode +
        (assignBy == null ? 0 : assignBy.hashCode);

  factory CookingJobsNoKitchenResponseDto.fromJson(Map<String, dynamic> json) => _$CookingJobsNoKitchenResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CookingJobsNoKitchenResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

