//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/cook_availability_response_dto.dart';
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:jazla_api/src/model/named_reference_response_dto.dart';
import 'package:jazla_api/src/model/public_product_size_response_dto.dart';
import 'package:jazla_api/src/model/optional_localized_text_response_dto.dart';
import 'package:jazla_api/src/model/product_image_response_dto.dart';
import 'package:jazla_api/src/model/incompatible_pair_response_dto.dart';
import 'package:jazla_api/src/model/product_dish_response_dto.dart';
import 'package:jazla_api/src/model/product_packaging_response_dto.dart';
import 'package:jazla_api/src/model/product_vendor_response_dto.dart';
import 'package:jazla_api/src/model/public_product_cutting_response_dto.dart';
import 'package:jazla_api/src/model/public_cook_option_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'public_product_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PublicProductResponseDto {
  /// Returns a new [PublicProductResponseDto] instance.
  PublicProductResponseDto({

    required  this.id,

    required  this.vendor,

    required  this.name,

    required  this.description,

    required  this.category,

    required  this.meatType,

    required  this.fulfilment,

    required  this.isAvailable,

    required  this.images,

    required  this.sizes,

    required  this.defaultSizeId,

    required  this.cuttings,

    required  this.packagings,

    required  this.exclusions,

    required  this.incompatiblePairs,

    required  this.minPriceHalalas,

     this.ratingAvg,

     this.ratingCount,

     this.pointsToEarn,

     this.orderType,

     this.dishId,

     this.dish,

     this.servesPeople,

     this.cookReadyDate,

     this.readyInMinutes,

     this.cookOptions,

     this.cookAvailability,
  });

      /// The product id (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The vendor selling the product.
  @JsonKey(
    
    name: r'vendor',
    required: true,
    includeIfNull: false,
  )


  final ProductVendorResponseDto vendor;



      /// The product name in Arabic and English.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;



      /// The description in Arabic and English, each null when absent.
  @JsonKey(
    
    name: r'description',
    required: true,
    includeIfNull: false,
  )


  final OptionalLocalizedTextResponseDto description;



      /// The product’s category, with its name.
  @JsonKey(
    
    name: r'category',
    required: true,
    includeIfNull: false,
  )


  final NamedReferenceResponseDto category;



      /// The product’s meat type, with its name; null when it has none.
  @JsonKey(
    
    name: r'meatType',
    required: true,
    includeIfNull: true,
  )


  final NamedReferenceResponseDto? meatType;



      /// How the product reaches the customer: `delivery`, `pickup` or `both`.
  @JsonKey(
    
    name: r'fulfilment',
    required: true,
    includeIfNull: false,
  unknownEnumValue: PublicProductResponseDtoFulfilmentEnum.unknownDefaultOpenApi,
  )


  final PublicProductResponseDtoFulfilmentEnum fulfilment;



      /// Whether the product can be ordered now; `false`: out of stock (the page shows it, nothing can be added). An unavailable product is left out of the public list.
  @JsonKey(
    
    name: r'isAvailable',
    required: true,
    includeIfNull: false,
  )


  final bool isAvailable;



      /// The images in display order, the first is the cover.
  @JsonKey(
    
    name: r'images',
    required: true,
    includeIfNull: false,
  )


  final List<ProductImageResponseDto> images;



      /// The sizes to choose from, in display order, each with its approximate weight, price and availability; at least one.
  @JsonKey(
    
    name: r'sizes',
    required: true,
    includeIfNull: false,
  )


  final List<PublicProductSizeResponseDto> sizes;



      /// The size chosen when the page opens: the first available size in display order; null when no size is available.
  @JsonKey(
    
    name: r'defaultSizeId',
    required: true,
    includeIfNull: true,
  )


  final String? defaultSizeId;



      /// The cutting styles to choose from, with their extra prices; empty when there is no cutting choice. With any, the customer must choose one (OPTION_REQUIRED).
  @JsonKey(
    
    name: r'cuttings',
    required: true,
    includeIfNull: false,
  )


  final List<PublicProductCuttingResponseDto> cuttings;



      /// The packagings to choose from (`trays`, `bags`, `vacuum`, `none`), with their extra prices; empty when there is no packaging choice.
  @JsonKey(
    
    name: r'packagings',
    required: true,
    includeIfNull: false,
  )


  final List<ProductPackagingResponseDto> packagings;



      /// The \"without\" items the customer may ask to leave out.
  @JsonKey(
    
    name: r'exclusions',
    required: true,
    includeIfNull: false,
  )


  final List<NamedReferenceResponseDto> exclusions;



      /// Cutting style and packaging pairs among this product’s options that may not be chosen together (admin rules); the cart’s line price (CRT-API-1) will refuse one (INCOMPATIBLE_CUTTING_PACKAGING). Empty when none applies.
  @JsonKey(
    
    name: r'incompatiblePairs',
    required: true,
    includeIfNull: false,
  )


  final List<IncompatiblePairResponseDto> incompatiblePairs;



      /// The lowest size price in halalas, VAT included (`95000` is 950.00 SAR): the \"from\" price.
  @JsonKey(
    
    name: r'minPriceHalalas',
    required: true,
    includeIfNull: false,
  )


  final num minPriceHalalas;



      /// The average order stars of the ratings of orders holding it, one decimal (RAT-API-1), as on the cards; null before the first rating and while `features.ratings` is off.
  @JsonKey(
    
    name: r'ratingAvg',
    required: false,
    includeIfNull: false,
  )


  final num? ratingAvg;



      /// How many ratings `ratingAvg` averages; null while `features.ratings` is off (hide the stars).
  @JsonKey(
    
    name: r'ratingCount',
    required: false,
    includeIfNull: false,
  )


  final int? ratingCount;



      /// The loyalty points the cheapest order of one unit earns under today’s earn rule (LOY-API-1): `minPriceHalalas` plus the cheapest cutting style’s extra when the product offers cutting styles (one is required; packaging is optional), at `pointsPerRiyal` × the amount in halalas ÷ 100, rounded down once (57.60 SAR at 3 points per riyal earns 172), as earned once delivered or collected. Null while `features.loyalty` is off (hide it). A guide: an order earns on what it actually costs after discounts.
  @JsonKey(
    
    name: r'pointsToEarn',
    required: false,
    includeIfNull: false,
  )


  final int? pointsToEarn;



      /// The kind of order it makes (KIT-API-1): `ready_meat`, `cooked` (a cooked dish of JAZLA, delivered only) or `adha`. Always sent by the API; optional in the schema only so clients built before it still compile.
  @JsonKey(
    
    name: r'orderType',
    required: false,
    includeIfNull: false,
  unknownEnumValue: PublicProductResponseDtoOrderTypeEnum.unknownDefaultOpenApi,
  )


  final PublicProductResponseDtoOrderTypeEnum? orderType;



      /// The dish a `cooked` product is (the id of `dish`, as product writes take it); null for every other type. Always sent by the API; optional in the schema only so clients built before it still compile.
  @JsonKey(
    
    name: r'dishId',
    required: false,
    includeIfNull: false,
  )


  final String? dishId;



      /// The dish a `cooked` product is; null for every other type. Always sent by the API; optional in the schema only so clients built before it still compile.
  @JsonKey(
    
    name: r'dish',
    required: false,
    includeIfNull: false,
  )


  final ProductDishResponseDto? dish;



      /// How many people one unit serves: a `cooked` product only (its dish); null otherwise. Always sent by the API; optional in the schema only so clients built before it still compile.
  @JsonKey(
    
    name: r'servesPeople',
    required: false,
    includeIfNull: false,
  )


  final int? servesPeople;



      /// The earliest Riyadh day (`yyyy-MM-dd`) it can arrive cooked if ordered now (`cutoffs.cooked`): set on `cooked` products and on products with a cook option; null otherwise, while `features.kitchens` is off, when no day is open, and in the admin and vendor lists. Always sent by the API; optional in the schema only so clients built before it still compile.
  @JsonKey(
    
    name: r'cookReadyDate',
    required: false,
    includeIfNull: false,
  )


  final DateTime? cookReadyDate;



      /// Minutes from now until the delivery window opens on `cookReadyDate` (Riyadh): the soonest the cooked food can reach the customer; null exactly when `cookReadyDate` is. Answers may be cached up to 30 seconds. Always sent by the API; optional in the schema only so clients built before it still compile.
  @JsonKey(
    
    name: r'readyInMinutes',
    required: false,
    includeIfNull: false,
  )


  final int? readyInMinutes;



      /// The dishes it can be cooked as, «اطبخها لي» (send one as `cookDishId` on the cart line), by dish name: only active dishes an active kitchen cooks; empty for none, for a `cooked` product, and while `features.kitchens` is off. Always sent by the API; optional in the schema only so clients built before it still compile.
  @JsonKey(
    
    name: r'cookOptions',
    required: false,
    includeIfNull: false,
  )


  final List<PublicCookOptionResponseDto>? cookOptions;



      /// When it can arrive cooked if ordered now: set on a `cooked` product and on a product with a cook option; null otherwise, while `features.kitchens` is off, and when no day is open. Always sent by the API; optional in the schema only so clients built before it still compile.
  @JsonKey(
    
    name: r'cookAvailability',
    required: false,
    includeIfNull: false,
  )


  final CookAvailabilityResponseDto? cookAvailability;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PublicProductResponseDto &&
      other.id == id &&
      other.vendor == vendor &&
      other.name == name &&
      other.description == description &&
      other.category == category &&
      other.meatType == meatType &&
      other.fulfilment == fulfilment &&
      other.isAvailable == isAvailable &&
      other.images == images &&
      other.sizes == sizes &&
      other.defaultSizeId == defaultSizeId &&
      other.cuttings == cuttings &&
      other.packagings == packagings &&
      other.exclusions == exclusions &&
      other.incompatiblePairs == incompatiblePairs &&
      other.minPriceHalalas == minPriceHalalas &&
      other.ratingAvg == ratingAvg &&
      other.ratingCount == ratingCount &&
      other.pointsToEarn == pointsToEarn &&
      other.orderType == orderType &&
      other.dishId == dishId &&
      other.dish == dish &&
      other.servesPeople == servesPeople &&
      other.cookReadyDate == cookReadyDate &&
      other.readyInMinutes == readyInMinutes &&
      other.cookOptions == cookOptions &&
      other.cookAvailability == cookAvailability;

    @override
    int get hashCode =>
        id.hashCode +
        vendor.hashCode +
        name.hashCode +
        description.hashCode +
        category.hashCode +
        (meatType == null ? 0 : meatType.hashCode) +
        fulfilment.hashCode +
        isAvailable.hashCode +
        images.hashCode +
        sizes.hashCode +
        (defaultSizeId == null ? 0 : defaultSizeId.hashCode) +
        cuttings.hashCode +
        packagings.hashCode +
        exclusions.hashCode +
        incompatiblePairs.hashCode +
        minPriceHalalas.hashCode +
        (ratingAvg == null ? 0 : ratingAvg.hashCode) +
        (ratingCount == null ? 0 : ratingCount.hashCode) +
        (pointsToEarn == null ? 0 : pointsToEarn.hashCode) +
        orderType.hashCode +
        (dishId == null ? 0 : dishId.hashCode) +
        (dish == null ? 0 : dish.hashCode) +
        (servesPeople == null ? 0 : servesPeople.hashCode) +
        (cookReadyDate == null ? 0 : cookReadyDate.hashCode) +
        (readyInMinutes == null ? 0 : readyInMinutes.hashCode) +
        cookOptions.hashCode +
        (cookAvailability == null ? 0 : cookAvailability.hashCode);

  factory PublicProductResponseDto.fromJson(Map<String, dynamic> json) => _$PublicProductResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PublicProductResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// How the product reaches the customer: `delivery`, `pickup` or `both`.
enum PublicProductResponseDtoFulfilmentEnum {
    /// How the product reaches the customer: `delivery`, `pickup` or `both`.
@JsonValue(r'delivery')
delivery(r'delivery'),
    /// How the product reaches the customer: `delivery`, `pickup` or `both`.
@JsonValue(r'pickup')
pickup(r'pickup'),
    /// How the product reaches the customer: `delivery`, `pickup` or `both`.
@JsonValue(r'both')
both(r'both'),
    /// How the product reaches the customer: `delivery`, `pickup` or `both`.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const PublicProductResponseDtoFulfilmentEnum(this.value);

final String value;

@override
String toString() => value;
}


/// The kind of order it makes (KIT-API-1): `ready_meat`, `cooked` (a cooked dish of JAZLA, delivered only) or `adha`. Always sent by the API; optional in the schema only so clients built before it still compile.
enum PublicProductResponseDtoOrderTypeEnum {
    /// The kind of order it makes (KIT-API-1): `ready_meat`, `cooked` (a cooked dish of JAZLA, delivered only) or `adha`. Always sent by the API; optional in the schema only so clients built before it still compile.
@JsonValue(r'ready_meat')
readyMeat(r'ready_meat'),
    /// The kind of order it makes (KIT-API-1): `ready_meat`, `cooked` (a cooked dish of JAZLA, delivered only) or `adha`. Always sent by the API; optional in the schema only so clients built before it still compile.
@JsonValue(r'cooked')
cooked(r'cooked'),
    /// The kind of order it makes (KIT-API-1): `ready_meat`, `cooked` (a cooked dish of JAZLA, delivered only) or `adha`. Always sent by the API; optional in the schema only so clients built before it still compile.
@JsonValue(r'adha')
adha(r'adha'),
    /// The kind of order it makes (KIT-API-1): `ready_meat`, `cooked` (a cooked dish of JAZLA, delivered only) or `adha`. Always sent by the API; optional in the schema only so clients built before it still compile.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const PublicProductResponseDtoOrderTypeEnum(this.value);

final String value;

@override
String toString() => value;
}


