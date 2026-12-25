// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_conversation_counterpart_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedConversationCounterpartResponseDto
_$FeedConversationCounterpartResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('FeedConversationCounterpartResponseDto', json, (
      $checkedConvert,
    ) {
      $checkKeys(json, requiredKeys: const ['userId', 'name']);
      final val = FeedConversationCounterpartResponseDto(
        userId: $checkedConvert('userId', (v) => v as String),
        name: $checkedConvert('name', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$FeedConversationCounterpartResponseDtoToJson(
  FeedConversationCounterpartResponseDto instance,
) => <String, dynamic>{'userId': instance.userId, 'name': instance.name};
