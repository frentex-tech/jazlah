//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:jazla_api/src/model/product_vendor_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'product_card_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ProductCardResponseDto {
  /// Returns a new [ProductCardResponseDto] instance.
  ProductCardResponseDto({

    required  this.id,

    required  this.vendor,

    required  this.name,

    required  this.categoryId,

    required  this.meatTypeId,

    required  this.status,

    required  this.isAvailable,

    required  this.minPriceHalalas,

    required  this.coverUrl,

    required  this.createdAt,

     this.ratingAvg,

     this.ratingCount,

     this.pointsToEarn,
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



      /// The id (UUID) of the product’s category.
  @JsonKey(
    
    name: r'categoryId',
    required: true,
    includeIfNull: false,
  )


  final String categoryId;



      /// The id (UUID) of the product’s meat type; null when it has none.
  @JsonKey(
    
    name: r'meatTypeId',
    required: true,
    includeIfNull: true,
  )


  final String? meatTypeId;



      /// Where the product is: `draft` (being written, not submitted), `pending_review` (waiting for admin review, not editable), `published` (live; content edits go through change requests), `rejected` (sent back with a reason; edit and submit again). Public lists hold only `published`.
  @JsonKey(
    
    name: r'status',
    required: true,
    includeIfNull: false,
  unknownEnumValue: ProductCardResponseDtoStatusEnum.unknownDefaultOpenApi,
  )


  final ProductCardResponseDtoStatusEnum status;



      /// Whether the product can be ordered now (the vendor’s on and off switch). Public lists hold only available products.
  @JsonKey(
    
    name: r'isAvailable',
    required: true,
    includeIfNull: false,
  )


  final bool isAvailable;



      /// The lowest size price in halalas, VAT included (`95000` is 950.00 SAR), the \"from\" price of the card; null while the product has no size (a draft).
  @JsonKey(
    
    name: r'minPriceHalalas',
    required: true,
    includeIfNull: true,
  )


  final num? minPriceHalalas;



      /// The public URL of the first image, the cover; null while the product has no image.
  @JsonKey(
    
    name: r'coverUrl',
    required: true,
    includeIfNull: true,
  )


  final String? coverUrl;



      /// When the product was created, UTC ISO 8601; lists are ordered by it, newest first.
  @JsonKey(
    
    name: r'createdAt',
    required: true,
    includeIfNull: false,
  )


  final DateTime createdAt;



      /// The average order stars of the ratings of orders holding it, one decimal (RAT-API-1); null before the first rating and while `features.ratings` is off.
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



      /// The loyalty points the cheapest order of one unit earns under today’s earn rule (LOY-API-1): `minPriceHalalas` plus the cheapest cutting style’s extra when the product offers cutting styles (one is required; packaging is optional), at `pointsPerRiyal` × the amount in halalas ÷ 100, rounded down once (57.60 SAR at 3 points per riyal earns 172), as earned once delivered or collected. Null while `features.loyalty` is off (hide it), and always in the admin and vendor product lists. A guide: an order earns on what it actually costs after discounts.
  @JsonKey(
    
    name: r'pointsToEarn',
    required: false,
    includeIfNull: false,
  )


  final int? pointsToEarn;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ProductCardResponseDto &&
      other.id == id &&
      other.vendor == vendor &&
      other.name == name &&
      other.categoryId == categoryId &&
      other.meatTypeId == meatTypeId &&
      other.status == status &&
      other.isAvailable == isAvailable &&
      other.minPriceHalalas == minPriceHalalas &&
      other.coverUrl == coverUrl &&
      other.createdAt == createdAt &&
      other.ratingAvg == ratingAvg &&
      other.ratingCount == ratingCount &&
      other.pointsToEarn == pointsToEarn;

    @override
    int get hashCode =>
        id.hashCode +
        vendor.hashCode +
        name.hashCode +
        categoryId.hashCode +
        (meatTypeId == null ? 0 : meatTypeId.hashCode) +
        status.hashCode +
        isAvailable.hashCode +
        (minPriceHalalas == null ? 0 : minPriceHalalas.hashCode) +
        (coverUrl == null ? 0 : coverUrl.hashCode) +
        createdAt.hashCode +
        (ratingAvg == null ? 0 : ratingAvg.hashCode) +
        (ratingCount == null ? 0 : ratingCount.hashCode) +
        (pointsToEarn == null ? 0 : pointsToEarn.hashCode);

  factory ProductCardResponseDto.fromJson(Map<String, dynamic> json) => _$ProductCardResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ProductCardResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

/// Where the product is: `draft` (being written, not submitted), `pending_review` (waiting for admin review, not editable), `published` (live; content edits go through change requests), `rejected` (sent back with a reason; edit and submit again). Public lists hold only `published`.
enum ProductCardResponseDtoStatusEnum {
    /// Where the product is: `draft` (being written, not submitted), `pending_review` (waiting for admin review, not editable), `published` (live; content edits go through change requests), `rejected` (sent back with a reason; edit and submit again). Public lists hold only `published`.
@JsonValue(r'draft')
draft(r'draft'),
    /// Where the product is: `draft` (being written, not submitted), `pending_review` (waiting for admin review, not editable), `published` (live; content edits go through change requests), `rejected` (sent back with a reason; edit and submit again). Public lists hold only `published`.
@JsonValue(r'pending_review')
pendingReview(r'pending_review'),
    /// Where the product is: `draft` (being written, not submitted), `pending_review` (waiting for admin review, not editable), `published` (live; content edits go through change requests), `rejected` (sent back with a reason; edit and submit again). Public lists hold only `published`.
@JsonValue(r'published')
published(r'published'),
    /// Where the product is: `draft` (being written, not submitted), `pending_review` (waiting for admin review, not editable), `published` (live; content edits go through change requests), `rejected` (sent back with a reason; edit and submit again). Public lists hold only `published`.
@JsonValue(r'rejected')
rejected(r'rejected'),
    /// Where the product is: `draft` (being written, not submitted), `pending_review` (waiting for admin review, not editable), `published` (live; content edits go through change requests), `rejected` (sent back with a reason; edit and submit again). Public lists hold only `published`.
@JsonValue(r'unknown_default_open_api')
unknownDefaultOpenApi(r'unknown_default_open_api');

const ProductCardResponseDtoStatusEnum(this.value);

final String value;

@override
String toString() => value;
}


