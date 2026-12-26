//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_buy_request_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'feed_buy_request_board_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedBuyRequestBoardResponseDto {
  /// Returns a new [FeedBuyRequestBoardResponseDto] instance.
  FeedBuyRequestBoardResponseDto({

    required  this.items,

    required  this.nextCursor,

    required  this.totalCount,
  });

      /// The requests.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<FeedBuyRequestResponseDto> items;



      /// The cursor of the next page with the same query; null on the last page.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;



      /// Every request matching the filters, whatever the cursor.
  @JsonKey(
    
    name: r'totalCount',
    required: true,
    includeIfNull: false,
  )


  final num totalCount;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedBuyRequestBoardResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor &&
      other.totalCount == totalCount;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode) +
        totalCount.hashCode;

  factory FeedBuyRequestBoardResponseDto.fromJson(Map<String, dynamic> json) => _$FeedBuyRequestBoardResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedBuyRequestBoardResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

