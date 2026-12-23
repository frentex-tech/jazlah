//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'public_dish_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PublicDishResponseDto {
  /// Returns a new [PublicDishResponseDto] instance.
  PublicDishResponseDto({

    required  this.id,

    required  this.name,

    required  this.servesPeople,
  });

      /// The dish id (UUID): list its products with GET /v1/public/products?dishId=….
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



      /// How many people one unit serves.
  @JsonKey(
    
    name: r'servesPeople',
    required: true,
    includeIfNull: false,
  )


  final num servesPeople;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PublicDishResponseDto &&
      other.id == id &&
      other.name == name &&
      other.servesPeople == servesPeople;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode +
        servesPeople.hashCode;

  factory PublicDishResponseDto.fromJson(Map<String, dynamic> json) => _$PublicDishResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PublicDishResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

