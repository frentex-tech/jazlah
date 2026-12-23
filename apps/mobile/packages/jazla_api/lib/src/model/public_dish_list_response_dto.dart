//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/public_dish_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'public_dish_list_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PublicDishListResponseDto {
  /// Returns a new [PublicDishListResponseDto] instance.
  PublicDishListResponseDto({

    required  this.items,
  });

      /// Every active dish that some active kitchen cooks and at least one buyable cooked product is, by Arabic name; empty when none.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<PublicDishResponseDto> items;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PublicDishListResponseDto &&
      other.items == items;

    @override
    int get hashCode =>
        items.hashCode;

  factory PublicDishListResponseDto.fromJson(Map<String, dynamic> json) => _$PublicDishListResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PublicDishListResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

