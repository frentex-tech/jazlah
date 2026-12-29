//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/localized_text_response_dto.dart';
import 'package:jazla_api/src/model/visit_farm_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'visit_vendor_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class VisitVendorResponseDto {
  /// Returns a new [VisitVendorResponseDto] instance.
  VisitVendorResponseDto({

    required  this.id,

    required  this.name,

    required  this.logoUrl,

    required  this.coverImageUrl,

    required  this.ratingAverage,

    required  this.ratingCount,

    required  this.city,

    required  this.isPlatform,

    required  this.visitFeeHalalas,

    required  this.feeCreditAvailable,

    required  this.farm,
  });

      /// The vendor.
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The store name.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: false,
  )


  final LocalizedTextResponseDto name;



      /// The store logo; null without one.
  @JsonKey(
    
    name: r'logoUrl',
    required: true,
    includeIfNull: true,
  )


  final String? logoUrl;



      /// The store cover photo (the public vendor’s `coverUrl`); null without one.
  @JsonKey(
    
    name: r'coverImageUrl',
    required: true,
    includeIfNull: true,
  )


  final String? coverImageUrl;



      /// The average store stars, one decimal; null before the first rating and while `features.ratings` is off.
  @JsonKey(
    
    name: r'ratingAverage',
    required: true,
    includeIfNull: true,
  )


  final num? ratingAverage;



      /// How many ratings `ratingAverage` averages; null before the first rating and while `features.ratings` is off.
  @JsonKey(
    
    name: r'ratingCount',
    required: true,
    includeIfNull: true,
  )


  final int? ratingCount;



      /// The store city; null for the platform store.
  @JsonKey(
    
    name: r'city',
    required: true,
    includeIfNull: true,
  )


  final String? city;



      /// Whether it is the platform’s own store.
  @JsonKey(
    
    name: r'isPlatform',
    required: true,
    includeIfNull: false,
  )


  final bool isPlatform;



      /// The visit fee per booking in halalas, VAT included; 0: free, no payment step.
  @JsonKey(
    
    name: r'visitFeeHalalas',
    required: true,
    includeIfNull: false,
  )


  final int visitFeeHalalas;



      /// Whether a paid fee comes off the price of an animal registered from the visit, once.
  @JsonKey(
    
    name: r'feeCreditAvailable',
    required: true,
    includeIfNull: false,
  )


  final bool feeCreditAvailable;



      /// The farm; `instructions` and `phone` are null here.
  @JsonKey(
    
    name: r'farm',
    required: true,
    includeIfNull: false,
  )


  final VisitFarmResponseDto farm;





    @override
    bool operator ==(Object other) => identical(this, other) || other is VisitVendorResponseDto &&
      other.id == id &&
      other.name == name &&
      other.logoUrl == logoUrl &&
      other.coverImageUrl == coverImageUrl &&
      other.ratingAverage == ratingAverage &&
      other.ratingCount == ratingCount &&
      other.city == city &&
      other.isPlatform == isPlatform &&
      other.visitFeeHalalas == visitFeeHalalas &&
      other.feeCreditAvailable == feeCreditAvailable &&
      other.farm == farm;

    @override
    int get hashCode =>
        id.hashCode +
        name.hashCode +
        (logoUrl == null ? 0 : logoUrl.hashCode) +
        (coverImageUrl == null ? 0 : coverImageUrl.hashCode) +
        (ratingAverage == null ? 0 : ratingAverage.hashCode) +
        (ratingCount == null ? 0 : ratingCount.hashCode) +
        (city == null ? 0 : city.hashCode) +
        isPlatform.hashCode +
        visitFeeHalalas.hashCode +
        feeCreditAvailable.hashCode +
        farm.hashCode;

  factory VisitVendorResponseDto.fromJson(Map<String, dynamic> json) => _$VisitVendorResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$VisitVendorResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

