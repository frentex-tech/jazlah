//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/animal_cutting_style_response_dto.dart';
import 'package:jazla_api/src/model/animal_packaging_response_dto.dart';
import 'package:jazla_api/src/model/pickup_point_response_dto.dart';
import 'package:jazla_api/src/model/animal_exclusion_item_response_dto.dart';
import 'package:jazla_api/src/model/fulfilment_method.dart';
import 'package:json_annotation/json_annotation.dart';

part 'animal_options_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AnimalOptionsResponseDto {
  /// Returns a new [AnimalOptionsResponseDto] instance.
  AnimalOptionsResponseDto({

    required  this.cuttingStyles,

    required  this.packagings,

    required  this.exclusionItems,

    required  this.fulfilmentMethods,

    required  this.pickupPoint,
  });

      /// The cutting styles offered.
  @JsonKey(
    
    name: r'cuttingStyles',
    required: true,
    includeIfNull: false,
  )


  final List<AnimalCuttingStyleResponseDto> cuttingStyles;



      /// The packagings offered, with their prices.
  @JsonKey(
    
    name: r'packagings',
    required: true,
    includeIfNull: false,
  )


  final List<AnimalPackagingResponseDto> packagings;



      /// The \"without\" items offered.
  @JsonKey(
    
    name: r'exclusionItems',
    required: true,
    includeIfNull: false,
  )


  final List<AnimalExclusionItemResponseDto> exclusionItems;



      /// How it can be received.
  @JsonKey(
    
    name: r'fulfilmentMethods',
    required: true,
    includeIfNull: false,
  )


  final List<FulfilmentMethod> fulfilmentMethods;



      /// The vendor’s pickup point in the cart’s shape, `hours` null until a day is chosen; null when pickup isn’t offered.
  @JsonKey(
    
    name: r'pickupPoint',
    required: true,
    includeIfNull: true,
  )


  final PickupPointResponseDto? pickupPoint;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AnimalOptionsResponseDto &&
      other.cuttingStyles == cuttingStyles &&
      other.packagings == packagings &&
      other.exclusionItems == exclusionItems &&
      other.fulfilmentMethods == fulfilmentMethods &&
      other.pickupPoint == pickupPoint;

    @override
    int get hashCode =>
        cuttingStyles.hashCode +
        packagings.hashCode +
        exclusionItems.hashCode +
        fulfilmentMethods.hashCode +
        (pickupPoint == null ? 0 : pickupPoint.hashCode);

  factory AnimalOptionsResponseDto.fromJson(Map<String, dynamic> json) => _$AnimalOptionsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AnimalOptionsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

