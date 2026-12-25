//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:json_annotation/json_annotation.dart';

part 'read_conversation_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class ReadConversationDto {
  /// Returns a new [ReadConversationDto] instance.
  ReadConversationDto({

    required  this.upToMessageId,
  });

      /// Every message of the other user at or before this one becomes read. Not in this conversation: VALIDATION_FAILED.
  @JsonKey(
    
    name: r'upToMessageId',
    required: true,
    includeIfNull: false,
  )


  final String upToMessageId;





    @override
    bool operator ==(Object other) => identical(this, other) || other is ReadConversationDto &&
      other.upToMessageId == upToMessageId;

    @override
    int get hashCode =>
        upToMessageId.hashCode;

  factory ReadConversationDto.fromJson(Map<String, dynamic> json) => _$ReadConversationDtoFromJson(json);

  Map<String, dynamic> toJson() => _$ReadConversationDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

