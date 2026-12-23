// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'adha_day_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdhaDayResponseDto _$AdhaDayResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdhaDayResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'date',
      'label',
      'hijriDay',
      'methods',
      'cookingAllowed',
      'allowedCuts',
      'slots',
      'capacity',
    ],
  );
  final val = AdhaDayResponseDto(
    date: $checkedConvert('date', (v) => v as String),
    label: $checkedConvert(
      'label',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    hijriDay: $checkedConvert('hijriDay', (v) => (v as num).toInt()),
    methods: $checkedConvert(
      'methods',
      (v) => $enumDecode(
        _$AdhaDayResponseDtoMethodsEnumEnumMap,
        v,
        unknownValue: AdhaDayResponseDtoMethodsEnum.unknownDefaultOpenApi,
      ),
    ),
    cookingAllowed: $checkedConvert('cookingAllowed', (v) => v as bool),
    allowedCuts: $checkedConvert(
      'allowedCuts',
      (v) => (v as List<dynamic>)
          .map((e) => AdhaCutResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    slots: $checkedConvert(
      'slots',
      (v) => (v as List<dynamic>)
          .map((e) => AdhaSlotResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    capacity: $checkedConvert('capacity', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$AdhaDayResponseDtoToJson(AdhaDayResponseDto instance) =>
    <String, dynamic>{
      'date': instance.date,
      'label': instance.label.toJson(),
      'hijriDay': instance.hijriDay,
      'methods': _$AdhaDayResponseDtoMethodsEnumEnumMap[instance.methods]!,
      'cookingAllowed': instance.cookingAllowed,
      'allowedCuts': instance.allowedCuts.map((e) => e.toJson()).toList(),
      'slots': instance.slots.map((e) => e.toJson()).toList(),
      'capacity': instance.capacity,
    };

const _$AdhaDayResponseDtoMethodsEnumEnumMap = {
  AdhaDayResponseDtoMethodsEnum.delivery: 'delivery',
  AdhaDayResponseDtoMethodsEnum.pickup: 'pickup',
  AdhaDayResponseDtoMethodsEnum.both: 'both',
  AdhaDayResponseDtoMethodsEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
