//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/public_story_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'public_story_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class PublicStoryPageResponseDto {
  /// Returns a new [PublicStoryPageResponseDto] instance.
  PublicStoryPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The stories on this page.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<PublicStoryResponseDto> items;



      /// Send as `cursor` for the next page; null on the last.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is PublicStoryPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory PublicStoryPageResponseDto.fromJson(Map<String, dynamic> json) => _$PublicStoryPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$PublicStoryPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

