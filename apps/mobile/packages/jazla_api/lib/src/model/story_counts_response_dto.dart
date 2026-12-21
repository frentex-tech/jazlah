//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'story_counts_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class StoryCountsResponseDto {
  /// Returns a new [StoryCountsResponseDto] instance.
  StoryCountsResponseDto({

    required  this.pending,

    required  this.approved,

    required  this.expired,

    required  this.rejected,

    required  this.hidden,

    required  this.publishedThisWeek,

    required  this.avgReviewMinutes,

    required  this.pointsAwarded,
  });

      /// Waiting for review.
  @JsonKey(
    
    name: r'pending',
    required: true,
    includeIfNull: false,
  )


  final int pending;



      /// Approved and still showing.
  @JsonKey(
    
    name: r'approved',
    required: true,
    includeIfNull: false,
  )


  final int approved;



      /// Approved and past their end (no longer showing).
  @JsonKey(
    
    name: r'expired',
    required: true,
    includeIfNull: false,
  )


  final int expired;



      /// Rejected.
  @JsonKey(
    
    name: r'rejected',
    required: true,
    includeIfNull: false,
  )


  final int rejected;



      /// Hidden after publishing.
  @JsonKey(
    
    name: r'hidden',
    required: true,
    includeIfNull: false,
  )


  final int hidden;



      /// Published since the start of this Riyadh week (Sunday 00:00), still showing or not.
  @JsonKey(
    
    name: r'publishedThisWeek',
    required: true,
    includeIfNull: false,
  )


  final int publishedThisWeek;



      /// Average minutes from posting to approve or reject, over the last 30 days (Jazlah’s own and post-moderation stories left out); null when none was reviewed.
  @JsonKey(
    
    name: r'avgReviewMinutes',
    required: true,
    includeIfNull: true,
  )


  final int? avgReviewMinutes;



      /// Loyalty points given for published stories over the last 30 days.
  @JsonKey(
    
    name: r'pointsAwarded',
    required: true,
    includeIfNull: false,
  )


  final int pointsAwarded;





    @override
    bool operator ==(Object other) => identical(this, other) || other is StoryCountsResponseDto &&
      other.pending == pending &&
      other.approved == approved &&
      other.expired == expired &&
      other.rejected == rejected &&
      other.hidden == hidden &&
      other.publishedThisWeek == publishedThisWeek &&
      other.avgReviewMinutes == avgReviewMinutes &&
      other.pointsAwarded == pointsAwarded;

    @override
    int get hashCode =>
        pending.hashCode +
        approved.hashCode +
        expired.hashCode +
        rejected.hashCode +
        hidden.hashCode +
        publishedThisWeek.hashCode +
        (avgReviewMinutes == null ? 0 : avgReviewMinutes.hashCode) +
        pointsAwarded.hashCode;

  factory StoryCountsResponseDto.fromJson(Map<String, dynamic> json) => _$StoryCountsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$StoryCountsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

