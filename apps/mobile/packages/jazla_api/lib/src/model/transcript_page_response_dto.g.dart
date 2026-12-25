// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'transcript_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

TranscriptPageResponseDto _$TranscriptPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('TranscriptPageResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'conversationId',
      'participants',
      'items',
      'nextCursor',
    ],
  );
  final val = TranscriptPageResponseDto(
    conversationId: $checkedConvert('conversationId', (v) => v as String),
    participants: $checkedConvert(
      'participants',
      (v) => (v as List<dynamic>)
          .map(
            (e) =>
                ModerationUserResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) => TranscriptMessageResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$TranscriptPageResponseDtoToJson(
  TranscriptPageResponseDto instance,
) => <String, dynamic>{
  'conversationId': instance.conversationId,
  'participants': instance.participants.map((e) => e.toJson()).toList(),
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
