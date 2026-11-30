//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/story_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'story_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class StoryPageResponseDto {
  /// Returns a new [StoryPageResponseDto] instance.
  StoryPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The stories on this page.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<StoryResponseDto> items;



      /// Send as `cursor` for the next page; null on the last.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is StoryPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory StoryPageResponseDto.fromJson(Map<String, dynamic> json) => _$StoryPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$StoryPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

