// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_complaint_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateComplaintDto _$CreateComplaintDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CreateComplaintDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['reason', 'text', 'mediaIds']);
      final val = CreateComplaintDto(
        reason: $checkedConvert(
          'reason',
          (v) => $enumDecode(
            _$CreateComplaintDtoReasonEnumEnumMap,
            v,
            unknownValue: CreateComplaintDtoReasonEnum.unknownDefaultOpenApi,
          ),
        ),
        text: $checkedConvert('text', (v) => v as String),
        mediaIds: $checkedConvert(
          'mediaIds',
          (v) => (v as List<dynamic>).map((e) => e as String).toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$CreateComplaintDtoToJson(CreateComplaintDto instance) =>
    <String, dynamic>{
      'reason': _$CreateComplaintDtoReasonEnumEnumMap[instance.reason]!,
      'text': instance.text,
      'mediaIds': instance.mediaIds,
    };

const _$CreateComplaintDtoReasonEnumEnumMap = {
  CreateComplaintDtoReasonEnum.quality: 'quality',
  CreateComplaintDtoReasonEnum.missing: 'missing',
  CreateComplaintDtoReasonEnum.wrong: 'wrong',
  CreateComplaintDtoReasonEnum.late_: 'late',
  CreateComplaintDtoReasonEnum.other: 'other',
  CreateComplaintDtoReasonEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
