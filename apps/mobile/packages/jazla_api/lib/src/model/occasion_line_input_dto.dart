//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'occasion_line_input_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OccasionLineInputDto {
  /// Returns a new [OccasionLineInputDto] instance.
  OccasionLineInputDto({

    required  this.productId,

    required  this.sizeId,

    required  this.quantity,

     this.cuttingStyleId,

     this.packaging,

     this.exclusionItemIds,

     this.cookDishId,
  });

      /// The product, one of `GET /v1/customer/occasions/products` (OCCASION_PRODUCT_NOT_OFFERED otherwise).
  @JsonKey(
    
    name: r'productId',
    required: true,
    includeIfNull: false,
  )


  final String productId;



      /// The size (`sizes[].id` of the product).
  @JsonKey(
    
    name: r'sizeId',
    required: true,
    includeIfNull: false,
  )


  final String sizeId;



      /// How many carcasses, 1 to 100.
          // minimum: 1
          // maximum: 100
  @JsonKey(
    
    name: r'quantity',
    required: true,
    includeIfNull: false,
  )


  final int quantity;



      /// The cut (`cuttings[].cuttingStyleId`); null or left out: the product’s first cut, or none when it has none.
  @JsonKey(
    
    name: r'cuttingStyleId',
    required: false,
    includeIfNull: false,
  )


  final String? cuttingStyleId;



      /// The packaging (`packagings[].packaging`); null or left out: the product’s first packaging, or none when it has none.
  @JsonKey(
    
    name: r'packaging',
    required: false,
    includeIfNull: false,
  unknownEnumValue: OccasionLineInputDtoPackagingEnum.unknownDefaultOpenApi,
  )


  final OccasionLineInputDtoPackagingEnum? packaging;



      /// The \"without\" items (`exclusions[].id`), each once, at most 20; left out: none.
  @JsonKey(
    
    name: r'exclusionItemIds',
    required: false,
    includeIfNull: false,
  )


  final List<String>? exclusionItemIds;



      /// A cook option’s dish of the product («اطبخها لي»; delivery only: FULFILMENT_NOT_SUPPORTED for pickup). Every line of a request is cooked or none is: OCCASION_COOKING_MIXED (`details.lineIndex`). COOK_OPTION_INVALID (`details.lineIndex`) for a dish the product does not offer now (none while the `kitchens` flag is off).
  @JsonKey(
    
    name: r'cookDishId',
    required: false,
    includeIfNull: false,
  )


  final String? cookDishId;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OccasionLineInputDto &&
      other.productId == productId &&
      other.sizeId == sizeId &&
      other.quantity == quantity &&
      other.cuttingStyleId == cuttingStyleId &&
      other.packaging == packaging &&
      other.exclusionItemIds == exclusionItemIds &&
      other.cookDishId == cookDishId;

    @override
    int get hashCode =>
        productId.hashCode +
        sizeId.hashCode +
        quantity.hashCode +
        (cuttingStyleId == null ? 0 : cuttingStyleId.hashCode) +
        (packaging == null ? 0 : packaging.hashCode) +
        exclusionItemIds.hashCode +
        (cookDishId == null ? 0 : cookDishId.hashCode);

  factory OccasionLineInputDto.fromJson(Map<String, dynamic> json) => _$OccasionLineInputDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OccasionLineInputDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// The packaging (`packagings[].packaging`); null or left out: the product’s first packaging, or none when it has none.
enum OccasionLineInputDtoPackagingEnum {
    /// The packaging (`packagings[].packaging`); null or left out: the product’s first packaging, or none when it has none.
@JsonValue(r'trays')
trays(r'trays'),
    /// The packaging (`packagings[].packaging`); null or left out: the product’s first packaging, or none when it has none.
@JsonValue(r'bags')
bags(r'bags'),
    /// The packaging (`packagings[].packaging`); null or left out: the product’s first packaging, or none when it has none.
@JsonValue(r'vacuum')
vacuum(r'vacuum'),
    /// The packaging (`packagings[].packaging`); null or left out: the product’s first packaging, or none when it has none.
@JsonValue(r'none')
none(r'none'),
    /// The packaging (`packagings[].packaging`); null or left out: the product’s first packaging, or none when it has none.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const OccasionLineInputDtoPackagingEnum(this.value);

final String value;

@override
String toString() => value;
}


