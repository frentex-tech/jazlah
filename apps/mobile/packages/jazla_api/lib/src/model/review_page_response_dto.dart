//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/rating_summary_response_dto.dart';
import 'package:jazla_api/src/model/review_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'review_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReviewPageResponseDto {
  /// Returns a new [ReviewPageResponseDto] instance.
  ReviewPageResponseDto({

    required  this.summary,

    required  this.items,

    required  this.nextCursor,
  });

      /// The average and count over every rating, hidden ones included.
  @JsonKey(
    
    name: r'summary',
    required: true,
    includeIfNull: false,
  )


  final RatingSummaryResponseDto summary;



      /// The items on this page.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<ReviewResponseDto> items;



      /// Send as `cursor` for the next page; null on the last.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ReviewPageResponseDto &&
      other.summary == summary &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        summary.hashCode +
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory ReviewPageResponseDto.fromJson(Map<String, dynamic> json) => _$ReviewPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ReviewPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

