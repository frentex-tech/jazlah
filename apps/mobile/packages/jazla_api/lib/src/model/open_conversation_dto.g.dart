// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'open_conversation_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OpenConversationDto _$OpenConversationDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('OpenConversationDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['contextType', 'contextId']);
      final val = OpenConversationDto(
        contextType: $checkedConvert(
          'contextType',
          (v) => $enumDecode(
            _$ConversationContextTypeEnumMap,
            v,
            unknownValue: ConversationContextType.unknownDefaultOpenApi,
          ),
        ),
        contextId: $checkedConvert('contextId', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$OpenConversationDtoToJson(
  OpenConversationDto instance,
) => <String, dynamic>{
  'contextType': _$ConversationContextTypeEnumMap[instance.contextType]!,
  'contextId': instance.contextId,
};

const _$ConversationContextTypeEnumMap = {
  ConversationContextType.listing: 'feed_listing',
  ConversationContextType.buyRequest: 'feed_buy_request',
  ConversationContextType.unknownDefaultOpenApi: 'unknown_default_open_api',
};
