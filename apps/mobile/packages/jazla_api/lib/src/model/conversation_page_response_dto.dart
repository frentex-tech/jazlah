//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/conversation_response_dto.dart';
import 'package:json_annotation/json_annotation.dart';

part 'conversation_page_response_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ConversationPageResponseDto {
  /// Returns a new [ConversationPageResponseDto] instance.
  ConversationPageResponseDto({

    required  this.items,

    required  this.nextCursor,
  });

      /// The conversations on this page.
  @JsonKey(
    
    name: r'items',
    required: true,
    includeIfNull: false,
  )


  final List<ConversationResponseDto> items;



      /// Send as `cursor` for the next page; null on the last.
  @JsonKey(
    
    name: r'nextCursor',
    required: true,
    includeIfNull: true,
  )


  final String? nextCursor;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ConversationPageResponseDto &&
      other.items == items &&
      other.nextCursor == nextCursor;

    @override
    int get hashCode =>
        items.hashCode +
        (nextCursor == null ? 0 : nextCursor.hashCode);

  factory ConversationPageResponseDto.fromJson(Map<String, dynamic> json) => _$ConversationPageResponseDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ConversationPageResponseDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

