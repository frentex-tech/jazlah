//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_listing_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'feed_listing_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedListingPageResponseDto {
  /// Returns a new [FeedListingPageResponseDto] instance.
  FeedListingPageResponseDto({

    required  this.items,

    required  this.nextCursor,

    required  this.totalCount,
  });

      /// The listings.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<FeedListingResponseDto> items;



      /// The next page's `cursor`, for the same filters and sort; null on the last page.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;



      /// Every listing matching the filters, ignoring the cursor: «عرض 24 إعلانًا».
  @JsonKey(
    
    name: r'totalCount',
    required: true,
    includeIfNull: false,
  )


  final int totalCount;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedListingPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor &&
      other.totalCount == totalCount;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode) +
        totalCount.hashCode;

  factory FeedListingPageResponseDto.fromJson(Map<String, dynamic> json) => _$FeedListingPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedListingPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

