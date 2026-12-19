//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'rating_summary_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class RatingSummaryResponseDto {
  /// Returns a new [RatingSummaryResponseDto] instance.
  RatingSummaryResponseDto({

    required  this.ratingAvg,

    required  this.ratingCount,
  });

      /// The average stars, one decimal; null before the first rating.
  @JsonKey(
    
    name: r'ratingAvg',
    required: true,
    includeIfNull: true,
  )


  final num? ratingAvg;



      /// How many ratings.
  @JsonKey(
    
    name: r'ratingCount',
    required: true,
    includeIfNull: false,
  )


  final int ratingCount;





    @override
    bool operator ==(Object other) => identical(this, other) || other is RatingSummaryResponseDto &&
      other.ratingAvg == ratingAvg &&
      other.ratingCount == ratingCount;

    @override
    int get hashCode =>
        (ratingAvg == null ? 0 : ratingAvg.hashCode) +
        ratingCount.hashCode;

  factory RatingSummaryResponseDto.fromJson(Map<String, dynamic> json) => _$RatingSummaryResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$RatingSummaryResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

