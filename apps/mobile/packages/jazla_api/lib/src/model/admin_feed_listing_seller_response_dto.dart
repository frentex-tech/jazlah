//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'admin_feed_listing_seller_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminFeedListingSellerResponseDto {
  /// Returns a new [AdminFeedListingSellerResponseDto] instance.
  AdminFeedListingSellerResponseDto({

    required  this.id,

    required  this.name,

    required  this.city,

    required  this.sellerSince,

    required  this.feedBanned,
  });

      /// The seller (UUID).
  @JsonKey(
    
    name: r'id',
    required: true,
    includeIfNull: false,
  )


  final String id;



      /// The seller’s name; null when they have none.
  @JsonKey(
    
    name: r'name',
    required: true,
    includeIfNull: true,
  )


  final String? name;



      /// The seller’s city; null when their profile has none.
  @JsonKey(
    
    name: r'city',
    required: true,
    includeIfNull: true,
  )


  final String? city;



      /// When they became a seller (UTC); null when unknown.
  @JsonKey(
    
    name: r'sellerSince',
    required: true,
    includeIfNull: true,
  )


  final DateTime? sellerSince;



      /// Whether they are banned from the feed now.
  @JsonKey(
    
    name: r'feedBanned',
    required: true,
    includeIfNull: false,
  )


  final bool feedBanned;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminFeedListingSellerResponseDto &&
      other.id == id &&
      other.name == name &&
      other.city == city &&
      other.sellerSince == sellerSince &&
      other.feedBanned == feedBanned;

    @override
    int get hashCode =>
        id.hashCode +
        (name == null ? 0 : name.hashCode) +
        (city == null ? 0 : city.hashCode) +
        (sellerSince == null ? 0 : sellerSince.hashCode) +
        feedBanned.hashCode;

  factory AdminFeedListingSellerResponseDto.fromJson(Map<String, dynamic> json) => _$AdminFeedListingSellerResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminFeedListingSellerResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

