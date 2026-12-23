//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/dish_name_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'create_dish_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class CreateDishDto {
  /// Returns a new [CreateDishDto] instance.
  CreateDishDto({

    required  this.name,

    required  this.servesPeople,

    required  this.costHalalas,

     this.isActive = true,
  });

      /// The dish name in Arabic and English, as customers see it.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final DishNameDto name;



      /// How many people one unit serves, 1 to 200.
          // minimum: 1
          // maximum: 200
  @JsonKey(
    
    name: r'servesPeople',
    required: true,
    includeIfNull: false,
  )


  final num servesPeople;



      /// What one unit costs JAZLA, in halalas (`9000` is 90.00 SAR), 0 to 10,000,000; for reports only, never shown to customers.
          // minimum: 0
          // maximum: 10000000
  @JsonKey(
    
    name: r'costHalalas',
    required: true,
    includeIfNull: false,
  )


  final num costHalalas;



      /// Whether it is offered; left out: active. An inactive dish is not offered as a cook option and its cooked products are unavailable.
  @JsonKey(
    defaultValue: true,
    name: r'isActive',
    required: false,
    includeIfNull: false,
  )


  final bool? isActive;





    @override
    bool operator ==(Object other) => identical(this, other) || other is CreateDishDto &&
      other.name == name &&
      other.servesPeople == servesPeople &&
      other.costHalalas == costHalalas &&
      other.isActive == isActive;

    @override
    int get hashCode =>
        name.hashCode +
        servesPeople.hashCode +
        costHalalas.hashCode +
        isActive.hashCode;

  factory CreateDishDto.fromJson(Map<String, dynamic> json) => _$CreateDishDtoFromJson(json);

  Map<String, dynamic> toJson() => _$CreateDishDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

