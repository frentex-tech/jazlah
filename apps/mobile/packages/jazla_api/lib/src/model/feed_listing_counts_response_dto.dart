//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'feed_listing_counts_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedListingCountsResponseDto {
  /// Returns a new [FeedListingCountsResponseDto] instance.
  FeedListingCountsResponseDto({

    required  this.active,

    required  this.paused,

    required  this.expired,

    required  this.removed,
  });

      /// «منشورة»: live now.
  @JsonKey(
    
    name: r'active',
    required: true,
    includeIfNull: false,
  )


  final int active;



      /// «متوقفة»: paused, not yet ended.
  @JsonKey(
    
    name: r'paused',
    required: true,
    includeIfNull: false,
  )


  final int paused;



      /// «منتهية»: ended, also those whose end passed before the job ran.
  @JsonKey(
    
    name: r'expired',
    required: true,
    includeIfNull: false,
  )


  final int expired;



      /// «محذوفة من الإدارة».
  @JsonKey(
    
    name: r'removed',
    required: true,
    includeIfNull: false,
  )


  final int removed;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedListingCountsResponseDto &&
      other.active == active &&
      other.paused == paused &&
      other.expired == expired &&
      other.removed == removed;

    @override
    int get hashCode =>
        active.hashCode +
        paused.hashCode +
        expired.hashCode +
        removed.hashCode;

  factory FeedListingCountsResponseDto.fromJson(Map<String, dynamic> json) => _$FeedListingCountsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedListingCountsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

