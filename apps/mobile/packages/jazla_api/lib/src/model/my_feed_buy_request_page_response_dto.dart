//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/my_feed_buy_request_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'my_feed_buy_request_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class MyFeedBuyRequestPageResponseDto {
  /// Returns a new [MyFeedBuyRequestPageResponseDto] instance.
  MyFeedBuyRequestPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The requests.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<MyFeedBuyRequestResponseDto> items;



      /// The cursor of the next page; null on the last page.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is MyFeedBuyRequestPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory MyFeedBuyRequestPageResponseDto.fromJson(Map<String, dynamic> json) => _$MyFeedBuyRequestPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$MyFeedBuyRequestPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

