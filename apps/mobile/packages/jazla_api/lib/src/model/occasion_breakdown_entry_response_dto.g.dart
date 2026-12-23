// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_breakdown_entry_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionBreakdownEntryResponseDto _$OccasionBreakdownEntryResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionBreakdownEntryResponseDto', json, (
  $checkedConvert,
) {
  $checkKeys(json, requiredKeys: const ['kind', 'label', 'amountHalalas']);
  final val = OccasionBreakdownEntryResponseDto(
    kind: $checkedConvert(
      'kind',
      (v) => $enumDecode(
        _$OccasionBreakdownKindEnumMap,
        v,
        unknownValue: OccasionBreakdownKind.unknownDefaultOpenApi,
      ),
    ),
    label: $checkedConvert(
      'label',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    amountHalalas: $checkedConvert('amountHalalas', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$OccasionBreakdownEntryResponseDtoToJson(
  OccasionBreakdownEntryResponseDto instance,
) => <String, dynamic>{
  'kind': _$OccasionBreakdownKindEnumMap[instance.kind]!,
  'label': instance.label.toJson(),
  'amountHalalas': instance.amountHalalas,
};

const _$OccasionBreakdownKindEnumMap = {
  OccasionBreakdownKind.line: 'line',
  OccasionBreakdownKind.cook: 'cook',
  OccasionBreakdownKind.services: 'services',
  OccasionBreakdownKind.delivery: 'delivery',
  OccasionBreakdownKind.vat: 'vat',
  OccasionBreakdownKind.unknownDefaultOpenApi: 'unknown_default_open_api',
};
