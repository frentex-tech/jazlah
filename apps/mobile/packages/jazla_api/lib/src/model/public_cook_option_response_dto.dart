//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'public_cook_option_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PublicCookOptionResponseDto {
  /// Returns a new [PublicCookOptionResponseDto] instance.
  PublicCookOptionResponseDto({

    required  this.dishId,

    required  this.name,

    required  this.servesPeople,

    required  this.extraPriceHalalas,
  });

      /// The dish id (UUID): send it as `cookDishId` on the cart line.
  @JsonKey(
    
    name: r'dishId',
    required: true,
    includeIfNull: false,
  )


  final String dishId;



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



      /// The extra per unit, in halalas, VAT included; multiplied by the quantity.
  @JsonKey(
    
    name: r'extraPriceHalalas',
    required: true,
    includeIfNull: false,
  )


  final num extraPriceHalalas;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PublicCookOptionResponseDto &&
      other.dishId == dishId &&
      other.name == name &&
      other.servesPeople == servesPeople &&
      other.extraPriceHalalas == extraPriceHalalas;

    @override
    int get hashCode =>
        dishId.hashCode +
        name.hashCode +
        servesPeople.hashCode +
        extraPriceHalalas.hashCode;

  factory PublicCookOptionResponseDto.fromJson(Map<String, dynamic> json) => _$PublicCookOptionResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PublicCookOptionResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

