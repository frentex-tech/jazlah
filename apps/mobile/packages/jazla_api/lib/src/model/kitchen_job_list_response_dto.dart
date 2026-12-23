//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/kitchen_job_counts_response_dto.dart';
import 'package:jazla_api/src/model/kitchen_job_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'kitchen_job_list_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class KitchenJobListResponseDto {
  /// Returns a new [KitchenJobListResponseDto] instance.
  KitchenJobListResponseDto({

    required  this.items,

    required  this.counts,
  });

      /// The kitchen’s jobs due in the days that are not cancelled, by `dueAt`; empty when none.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<KitchenJobResponseDto> items;



      /// How many of `items` are in each column.
  @JsonKey(
    
    name: r'counts',
    required: true,
    includeIfNull: false,
  )


  final KitchenJobCountsResponseDto counts;





    @override
    bool operator ==(Object other) => identical(this, other) || other is KitchenJobListResponseDto &&
      other.items == items &&
      other.counts == counts;

    @override
    int get hashCode =>
        items.hashCode +
        counts.hashCode;

  factory KitchenJobListResponseDto.fromJson(Map<String, dynamic> json) => _$KitchenJobListResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$KitchenJobListResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

