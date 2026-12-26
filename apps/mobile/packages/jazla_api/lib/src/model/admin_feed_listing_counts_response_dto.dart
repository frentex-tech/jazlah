//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'admin_feed_listing_counts_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class AdminFeedListingCountsResponseDto {
  /// Returns a new [AdminFeedListingCountsResponseDto] instance.
  AdminFeedListingCountsResponseDto({

    required  this.reported,

    required  this.published,

    required  this.removedOrBanned,

    required  this.active,

    required  this.paused,

    required  this.expired,

    required  this.removed,
  });

      /// Listings with an open or in-review report («بانتظار المراجعة»).
  @JsonKey(
    
    name: r'reported',
    required: true,
    includeIfNull: false,
  )


  final int reported;



      /// Active, paused or expired listings («منشورة»).
  @JsonKey(
    
    name: r'published',
    required: true,
    includeIfNull: false,
  )


  final int published;



      /// Removed listings or a banned seller’s («مرفوضة ومحظورة»).
  @JsonKey(
    
    name: r'removedOrBanned',
    required: true,
    includeIfNull: false,
  )


  final int removedOrBanned;



      /// Active listings.
  @JsonKey(
    
    name: r'active',
    required: true,
    includeIfNull: false,
  )


  final int active;



      /// Paused listings.
  @JsonKey(
    
    name: r'paused',
    required: true,
    includeIfNull: false,
  )


  final int paused;



      /// Expired listings.
  @JsonKey(
    
    name: r'expired',
    required: true,
    includeIfNull: false,
  )


  final int expired;



      /// Removed listings.
  @JsonKey(
    
    name: r'removed',
    required: true,
    includeIfNull: false,
  )


  final int removed;





    @override
    bool operator ==(Object other) => identical(this, other) || other is AdminFeedListingCountsResponseDto &&
      other.reported == reported &&
      other.published == published &&
      other.removedOrBanned == removedOrBanned &&
      other.active == active &&
      other.paused == paused &&
      other.expired == expired &&
      other.removed == removed;

    @override
    int get hashCode =>
        reported.hashCode +
        published.hashCode +
        removedOrBanned.hashCode +
        active.hashCode +
        paused.hashCode +
        expired.hashCode +
        removed.hashCode;

  factory AdminFeedListingCountsResponseDto.fromJson(Map<String, dynamic> json) => _$AdminFeedListingCountsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$AdminFeedListingCountsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

