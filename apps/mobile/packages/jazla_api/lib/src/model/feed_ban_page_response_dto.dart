//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/feed_ban_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'feed_ban_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class FeedBanPageResponseDto {
  /// Returns a new [FeedBanPageResponseDto] instance.
  FeedBanPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The banned customers on this page.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<FeedBanResponseDto> items;



      /// Send as `cursor` for the next page; null on the last.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is FeedBanPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory FeedBanPageResponseDto.fromJson(Map<String, dynamic> json) => _$FeedBanPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$FeedBanPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

