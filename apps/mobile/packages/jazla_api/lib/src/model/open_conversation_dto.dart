//
// AUTO-GENERATED FILE, DO NOT MODIFY!
//

// ignore_for_file: unused_element
import 'package:jazla_api/src/model/conversation_context_type.dart';
import 'package:json_annotation/json_annotation.dart';

part 'open_conversation_dto.g.dart';


@JsonSerializable(
  checked: true,
  createToJson: true,
  disallowUnrecognizedKeys: false,
  explicitToJson: true,
)
class OpenConversationDto {
  /// Returns a new [OpenConversationDto] instance.
  OpenConversationDto({

    required  this.contextType,

    required  this.contextId,
  });

      /// What the conversation is about: a listing («تواصل مع البائع», the caller is the buyer) or a buy request (the caller is the responding seller).
  @JsonKey(
    
    name: r'contextType',
    required: true,
    includeIfNull: false,
  unknownEnumValue: ConversationContextType.unknownDefaultOpenApi,
  )


  final ConversationContextType contextType;



      /// The listing’s or buy request’s id.
  @JsonKey(
    
    name: r'contextId',
    required: true,
    includeIfNull: false,
  )


  final String contextId;





    @override
    bool operator ==(Object other) => identical(this, other) || other is OpenConversationDto &&
      other.contextType == contextType &&
      other.contextId == contextId;

    @override
    int get hashCode =>
        contextType.hashCode +
        contextId.hashCode;

  factory OpenConversationDto.fromJson(Map<String, dynamic> json) => _$OpenConversationDtoFromJson(json);

  Map<String, dynamic> toJson() => _$OpenConversationDtoToJson(this);

  @override
  String toString() {
    return toJson().toString();
  }

}

