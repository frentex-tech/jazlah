//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:jazla_api/src/model/occasion_cook_dish_response_dto.dart';
import 'package:jazla_api/src/model/occasion_named_response_dto.dart';
import 'package:jazla_api/src/model/occasion_line_size_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'occasion_line_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionLineResponseDto {
  /// Returns a new [OccasionLineResponseDto] instance.
  OccasionLineResponseDto({

    required  this.id,

    required  this.productId,

    required  this.name,

    required  this.imageUrl,

    required  this.size,

    required  this.cutting,

    required  this.packaging,

    required  this.exclusions,

    required  this.cookDish,

    required  this.quantity,

    required  this.estimateUnitPriceHalalas,

    required  this.unitPriceHalalas,

    required  this.cookExtraHalalas,

    required  this.totalHalalas,

     this.reservedAnimalId,
  });

      /// The line (UUID); null in an estimate, where nothing is stored.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: true,
  )


  final String? id;



      /// The product (UUID).
  @JsonKey(
    
    name: r'productId',
    required: true,
    includeIfNull: false,
  )


  final String productId;



      /// The product’s name when the request was sent, e.g. «خروف نعيمي».
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;



      /// The product’s first image; null when it had none.
  @JsonKey(
    
    name: r'imageUrl',
    required: true,
    includeIfNull: true,
  )


  final String? imageUrl;



      /// The size asked for.
  @JsonKey(
    
    name: r'size',
    required: true,
    includeIfNull: false,
  )


  final OccasionLineSizeResponseDto size;



      /// The cut: the one chosen, else the product’s first; null when the product has none.
  @JsonKey(
    
    name: r'cutting',
    required: true,
    includeIfNull: true,
  )


  final OccasionNamedResponseDto? cutting;



      /// The packaging: the one chosen, else the product’s first; null when the product has none.
  @JsonKey(
    
    name: r'packaging',
    required: true,
    includeIfNull: true,
  unknownEnumValue: OccasionLineResponseDtoPackagingEnum.unknownDefaultOpenApi,
  )


  final OccasionLineResponseDtoPackagingEnum? packaging;



      /// The \"without\" items chosen («بدون»).
  @JsonKey(
    
    name: r'exclusions',
    required: true,
    includeIfNull: false,
  )


  final List<OccasionNamedResponseDto> exclusions;



      /// The cook dish with its extra per animal; null without one.
  @JsonKey(
    
    name: r'cookDish',
    required: true,
    includeIfNull: true,
  )


  final OccasionCookDishResponseDto? cookDish;



      /// How many carcasses, 1 to 100.
  @JsonKey(
    
    name: r'quantity',
    required: true,
    includeIfNull: false,
  )


  final int quantity;



      /// The unit price at the estimate, halalas, VAT included: size + cut extra + packaging extra. Never changes.
  @JsonKey(
    
    name: r'estimateUnitPriceHalalas',
    required: true,
    includeIfNull: false,
  )


  final int estimateUnitPriceHalalas;



      /// The unit price now, halalas: the estimate’s, or the admin quote’s carcass price.
  @JsonKey(
    
    name: r'unitPriceHalalas',
    required: true,
    includeIfNull: false,
  )


  final int unitPriceHalalas;



      /// The cook extra of the whole line, `cookDish.extraHalalas` × `quantity`, halalas; 0 without a dish.
  @JsonKey(
    
    name: r'cookExtraHalalas',
    required: true,
    includeIfNull: false,
  )


  final int cookExtraHalalas;



      /// The line’s total, halalas: unit price × quantity + the cook extra.
  @JsonKey(
    
    name: r'totalHalalas',
    required: true,
    includeIfNull: false,
  )


  final int totalHalalas;



      /// The linked reserved animal this line sells (`linkedAnimal.id`): added by the admin quote at the animal’s agreed price, not priced by the carcass price (animals.md §4.4). Null on the lines the customer chose. Always sent by the API; optional in the schema only so clients built before it still parse.
  @JsonKey(
    
    name: r'reservedAnimalId',
    required: false,
    includeIfNull: false,
  )


  final String? reservedAnimalId;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionLineResponseDto &&
      other.id == id &&
      other.productId == productId &&
      other.name == name &&
      other.imageUrl == imageUrl &&
      other.size == size &&
      other.cutting == cutting &&
      other.packaging == packaging &&
      other.exclusions == exclusions &&
      other.cookDish == cookDish &&
      other.quantity == quantity &&
      other.estimateUnitPriceHalalas == estimateUnitPriceHalalas &&
      other.unitPriceHalalas == unitPriceHalalas &&
      other.cookExtraHalalas == cookExtraHalalas &&
      other.totalHalalas == totalHalalas &&
      other.reservedAnimalId == reservedAnimalId;

    @override
    int get hashCode =>
        (id == null ? 0 : id.hashCode) +
        productId.hashCode +
        name.hashCode +
        (imageUrl == null ? 0 : imageUrl.hashCode) +
        size.hashCode +
        (cutting == null ? 0 : cutting.hashCode) +
        (packaging == null ? 0 : packaging.hashCode) +
        exclusions.hashCode +
        (cookDish == null ? 0 : cookDish.hashCode) +
        quantity.hashCode +
        estimateUnitPriceHalalas.hashCode +
        unitPriceHalalas.hashCode +
        cookExtraHalalas.hashCode +
        totalHalalas.hashCode +
        (reservedAnimalId == null ? 0 : reservedAnimalId.hashCode);

  factory OccasionLineResponseDto.fromJson(Map<String, dynamic> json) => _$OccasionLineResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionLineResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// The packaging: the one chosen, else the product’s first; null when the product has none.
enum OccasionLineResponseDtoPackagingEnum {
    /// The packaging: the one chosen, else the product’s first; null when the product has none.
@JsonValue(r'trays')
trays(r'trays'),
    /// The packaging: the one chosen, else the product’s first; null when the product has none.
@JsonValue(r'bags')
bags(r'bags'),
    /// The packaging: the one chosen, else the product’s first; null when the product has none.
@JsonValue(r'vacuum')
vacuum(r'vacuum'),
    /// The packaging: the one chosen, else the product’s first; null when the product has none.
@JsonValue(r'none')
none(r'none'),
    /// The packaging: the one chosen, else the product’s first; null when the product has none.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const OccasionLineResponseDtoPackagingEnum(this.value);

final String value;

@override
String toString() => value;
}


