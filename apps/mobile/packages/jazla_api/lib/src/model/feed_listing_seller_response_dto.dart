//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'feed_listing_seller_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedListingSellerResponseDto {
  /// Returns a new [FeedListingSellerResponseDto] instance.
  FeedListingSellerResponseDto({

    required  this.id,

    required  this.name,

    required  this.city,

    required  this.sellerSince,
  });

      /// The seller (user id).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The business name of the approved application; null only if it no longer exists.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: true,
  )


  final String? name;



      /// The city of the approved application; null as `name`.
  @JsonKey(
    
    name: r'city',
    required: true,
    includeIfNull: true,
  )


  final String? city;



      /// When the seller was approved: «عضو منذ مارس 2026».
  @JsonKey(
    
    name: r'sellerSince',
    required: true,
    includeIfNull: true,
  )


  final DateTime? sellerSince;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedListingSellerResponseDto &&
      other.id == id &&
      other.name == name &&
      other.city == city &&
      other.sellerSince == sellerSince;

    @override
    int get hashCode =>
        id.hashCode +
        (name == null ? 0 : name.hashCode) +
        (city == null ? 0 : city.hashCode) +
        (sellerSince == null ? 0 : sellerSince.hashCode);

  factory FeedListingSellerResponseDto.fromJson(Map<String, dynamic> json) => _$FeedListingSellerResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedListingSellerResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

