// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'transcript_message_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

TranscriptMessageResponseDto _$TranscriptMessageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('TranscriptMessageResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'senderId',
      'type',
      'body',
      'image',
      'readAt',
      'createdAt',
    ],
  );
  final val = TranscriptMessageResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    senderId: $checkedConvert('senderId', (v) => v as String),
    type: $checkedConvert(
      'type',
      (v) => $enumDecode(
        _$TranscriptMessageTypeEnumMap,
        v,
        unknownValue: TranscriptMessageType.unknownDefaultOpenApi,
      ),
    ),
    body: $checkedConvert('body', (v) => v as String?),
    image: $checkedConvert(
      'image',
      (v) => v == null
          ? null
          : SignedFileResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    readAt: $checkedConvert(
      'readAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$TranscriptMessageResponseDtoToJson(
  TranscriptMessageResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'senderId': instance.senderId,
  'type': _$TranscriptMessageTypeEnumMap[instance.type]!,
  'body': instance.body,
  'image': instance.image?.toJson(),
  'readAt': instance.readAt?.toIso8601String(),
  'createdAt': instance.createdAt.toIso8601String(),
};

const _$TranscriptMessageTypeEnumMap = {
  TranscriptMessageType.text: 'text',
  TranscriptMessageType.image: 'image',
  TranscriptMessageType.unknownDefaultOpenApi: 'unknown_default_open_api',
};
