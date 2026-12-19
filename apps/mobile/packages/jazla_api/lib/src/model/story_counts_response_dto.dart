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

    required  this.rejected,

    required  this.hidden,
  });

      /// Waiting for review.
  @JsonKey(
    
    name: r'pending',
    required: true,
    includeIfNull: false,
  )


  final int pending;



      /// Approved, live or expired.
  @JsonKey(
    
    name: r'approved',
    required: true,
    includeIfNull: false,
  )


  final int approved;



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





    @override
    bool operator ==(Object other) => identical(this, other) || other is StoryCountsResponseDto &&
      other.pending == pending &&
      other.approved == approved &&
      other.rejected == rejected &&
      other.hidden == hidden;

    @override
    int get hashCode =>
        pending.hashCode +
        approved.hashCode +
        rejected.hashCode +
        hidden.hashCode;

  factory StoryCountsResponseDto.fromJson(Map<String, dynamic> json) => _$StoryCountsResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$StoryCountsResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

