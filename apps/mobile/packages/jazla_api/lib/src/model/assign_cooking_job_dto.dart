//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'assign_cooking_job_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AssignCookingJobDto {
  /// Returns a new [AssignCookingJobDto] instance.
  AssignCookingJobDto({

    required  this.kitchenId,
  });

      /// The kitchen (UUID), from the candidates.
  @JsonKey(
    
    name: r'kitchenId',
    required: true,
    includeIfNull: false,
  )


  final String kitchenId;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AssignCookingJobDto &&
      other.kitchenId == kitchenId;

    @override
    int get hashCode =>
        kitchenId.hashCode;

  factory AssignCookingJobDto.fromJson(Map<String, dynamic> json) => _$AssignCookingJobDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AssignCookingJobDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

