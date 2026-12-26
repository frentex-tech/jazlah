//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/chat_message_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'chat_message_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ChatMessagePageResponseDto {
  /// Returns a new [ChatMessagePageResponseDto] instance.
  ChatMessagePageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The messages on this page.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<ChatMessageResponseDto> items;



      /// Back-scroll: send as `cursor` for older messages; null on the last page and always with `after`.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ChatMessagePageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory ChatMessagePageResponseDto.fromJson(Map<String, dynamic> json) => _$ChatMessagePageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ChatMessagePageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

