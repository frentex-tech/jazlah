//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/dish_name_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'update_dish_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class UpdateDishDto {
  /// Returns a new [UpdateDishDto] instance.
  UpdateDishDto({

     this.name,

     this.servesPeople,

     this.costHalalas,

     this.isActive,
  });

      /// The new name in Arabic and English, both together; left out: the name stays.
  @JsonKey(
    
    name: r'name',
    required: false,
    includeIfNull: false,
  )


  final DishNameDto? name;



      /// How many people one unit serves, 1 to 200.
          // minimum: 1
          // maximum: 200
  @JsonKey(
    
    name: r'servesPeople',
    required: false,
    includeIfNull: false,
  )


  final num? servesPeople;



      /// What one unit costs JAZLA, in halalas, 0 to 10,000,000; for reports only.
          // minimum: 0
          // maximum: 10000000
  @JsonKey(
    
    name: r'costHalalas',
    required: false,
    includeIfNull: false,
  )


  final num? costHalalas;



      /// `false`: no longer offered (its cook options are hidden, its cooked products unavailable); `true`: offered again.
  @JsonKey(
    
    name: r'isActive',
    required: false,
    includeIfNull: false,
  )


  final bool? isActive;





    @override
    bool operator ==(Object other) => identical(this, other) || other is UpdateDishDto &&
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

  factory UpdateDishDto.fromJson(Map<String, dynamic> json) => _$UpdateDishDtoFromJson(json);

  Map<String, dynamic> toJson() => _$UpdateDishDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

