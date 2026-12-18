// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_complaint_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateComplaintDto _$CreateComplaintDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CreateComplaintDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['type', 'description', 'mediaIds']);
      final val = CreateComplaintDto(
        type: $checkedConvert(
          'type',
          (v) => $enumDecode(
            _$CreateComplaintDtoTypeEnumEnumMap,
            v,
            unknownValue: CreateComplaintDtoTypeEnum.unknownDefaultOpenApi,
          ),
        ),
        description: $checkedConvert('description', (v) => v as String),
        mediaIds: $checkedConvert(
          'mediaIds',
          (v) => (v as List<dynamic>).map((e) => e as String).toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$CreateComplaintDtoToJson(CreateComplaintDto instance) =>
    <String, dynamic>{
      'type': _$CreateComplaintDtoTypeEnumEnumMap[instance.type]!,
      'description': instance.description,
      'mediaIds': instance.mediaIds,
    };

const _$CreateComplaintDtoTypeEnumEnumMap = {
  CreateComplaintDtoTypeEnum.productQuality: 'product_quality',
  CreateComplaintDtoTypeEnum.missingItems: 'missing_items',
  CreateComplaintDtoTypeEnum.lateDelivery: 'late_delivery',
  CreateComplaintDtoTypeEnum.other: 'other',
  CreateComplaintDtoTypeEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};
