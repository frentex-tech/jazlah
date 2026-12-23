//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'kitchen_dish_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class KitchenDishResponseDto {
  /// Returns a new [KitchenDishResponseDto] instance.
  KitchenDishResponseDto({

    required  this.id,

    required  this.name,

    required  this.servesPeople,

    required  this.isActive,
  });

      /// The dish (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The dish name in Arabic and English.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;



      /// How many people one dish serves.
  @JsonKey(
    
    name: r'servesPeople',
    required: true,
    includeIfNull: false,
  )


  final num servesPeople;



      /// False: the dish is switched off in the catalog.
  @JsonKey(
    
    name: r'isActive',
    required: true,
    includeIfNull: false,
  )


  final bool isActive;





    @override
    bool operator ==(Object other) => identical(this, other) || other is KitchenDishResponseDto &&
      other.id == id &&
      other.name == name &&
      other.servesPeople == servesPeople &&
      other.isActive == isActive;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode +
        servesPeople.hashCode +
        isActive.hashCode;

  factory KitchenDishResponseDto.fromJson(Map<String, dynamic> json) => _$KitchenDishResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$KitchenDishResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

