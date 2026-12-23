//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/dish_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'dish_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DishPageResponseDto {
  /// Returns a new [DishPageResponseDto] instance.
  DishPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The dishes of this page, by Arabic name; empty when none match.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<DishResponseDto> items;



      /// Send as `cursor` for the next page; null on the last page.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is DishPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory DishPageResponseDto.fromJson(Map<String, dynamic> json) => _$DishPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$DishPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

