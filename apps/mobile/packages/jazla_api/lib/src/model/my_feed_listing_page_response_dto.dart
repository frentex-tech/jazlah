//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/my_feed_listing_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'my_feed_listing_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MyFeedListingPageResponseDto {
  /// Returns a new [MyFeedListingPageResponseDto] instance.
  MyFeedListingPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The listings.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<MyFeedListingResponseDto> items;



      /// The next page's `cursor`; null on the last page.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is MyFeedListingPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory MyFeedListingPageResponseDto.fromJson(Map<String, dynamic> json) => _$MyFeedListingPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$MyFeedListingPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

