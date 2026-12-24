//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/kitchen_job_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'kitchen_job_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class KitchenJobPageResponseDto {
  /// Returns a new [KitchenJobPageResponseDto] instance.
  KitchenJobPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The jobs of this page, newest first; empty when none.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<KitchenJobResponseDto> items;



      /// Send as `cursor` for the next page; null on the last page.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is KitchenJobPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory KitchenJobPageResponseDto.fromJson(Map<String, dynamic> json) => _$KitchenJobPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$KitchenJobPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

