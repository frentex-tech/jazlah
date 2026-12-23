//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/admin_cooking_job_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'admin_cooking_job_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminCookingJobPageResponseDto {
  /// Returns a new [AdminCookingJobPageResponseDto] instance.
  AdminCookingJobPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The jobs of this page, by `dueAt` then id; empty when none.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<AdminCookingJobResponseDto> items;



      /// Send as `cursor` for the next page; null on the last page.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminCookingJobPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory AdminCookingJobPageResponseDto.fromJson(Map<String, dynamic> json) => _$AdminCookingJobPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminCookingJobPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

