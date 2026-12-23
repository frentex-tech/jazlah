//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'dish_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class DishResponseDto {
  /// Returns a new [DishResponseDto] instance.
  DishResponseDto({

    required  this.id,

    required  this.name,

    required  this.servesPeople,

    required  this.costHalalas,

    required  this.isActive,

    required  this.kitchensCount,

    required  this.createdAt,
  });

      /// The dish id (UUID).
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



      /// What one unit costs JAZLA, in halalas; for reports only.
  @JsonKey(
    
    name: r'costHalalas',
    required: true,
    includeIfNull: false,
  )


  final num costHalalas;



      /// Whether it is offered (as a cook option, and its cooked products).
  @JsonKey(
    
    name: r'isActive',
    required: true,
    includeIfNull: false,
  )


  final bool isActive;



      /// How many kitchens (active or paused) cook it.
  @JsonKey(
    
    name: r'kitchensCount',
    required: true,
    includeIfNull: false,
  )


  final num kitchensCount;



      /// When the dish was added, UTC ISO 8601.
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;





    @override
    bool operator ==(Object other) => identical(this, other) || other is DishResponseDto &&
      other.id == id &&
      other.name == name &&
      other.servesPeople == servesPeople &&
      other.costHalalas == costHalalas &&
      other.isActive == isActive &&
      other.kitchensCount == kitchensCount &&
      other.createdAt == createdAt;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode +
        servesPeople.hashCode +
        costHalalas.hashCode +
        isActive.hashCode +
        kitchensCount.hashCode +
        createdAt.hashCode;

  factory DishResponseDto.fromJson(Map<String, dynamic> json) => _$DishResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$DishResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

