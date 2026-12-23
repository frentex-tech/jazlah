// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'kitchen_summary_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

KitchenSummaryResponseDto _$KitchenSummaryResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('KitchenSummaryResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'name', 'status']);
  final val = KitchenSummaryResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$KitchenStatusEnumMap,
        v,
        unknownValue: KitchenStatus.unknownDefaultOpenApi,
      ),
    ),
  );
  return val;
});

Map<String, dynamic> _$KitchenSummaryResponseDtoToJson(
  KitchenSummaryResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name.toJson(),
  'status': _$KitchenStatusEnumMap[instance.status]!,
};

const _$KitchenStatusEnumMap = {
  KitchenStatus.active: 'active',
  KitchenStatus.paused: 'paused',
  KitchenStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};
