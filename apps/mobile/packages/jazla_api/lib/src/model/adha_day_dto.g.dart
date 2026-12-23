// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'adha_day_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdhaDayDto _$AdhaDayDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AdhaDayDto', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'date',
          'methods',
          'cookingAllowed',
          'allowedCutIds',
          'slots',
        ],
      );
      final val = AdhaDayDto(
        date: $checkedConvert('date', (v) => v as String),
        methods: $checkedConvert(
          'methods',
          (v) => $enumDecode(
            _$AdhaDayDtoMethodsEnumEnumMap,
            v,
            unknownValue: AdhaDayDtoMethodsEnum.unknownDefaultOpenApi,
          ),
        ),
        cookingAllowed: $checkedConvert('cookingAllowed', (v) => v as bool),
        allowedCutIds: $checkedConvert(
          'allowedCutIds',
          (v) => (v as List<dynamic>).map((e) => e as String).toList(),
        ),
        slots: $checkedConvert(
          'slots',
          (v) => (v as List<dynamic>)
              .map((e) => AdhaSlotDto.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$AdhaDayDtoToJson(AdhaDayDto instance) =>
    <String, dynamic>{
      'date': instance.date,
      'methods': _$AdhaDayDtoMethodsEnumEnumMap[instance.methods]!,
      'cookingAllowed': instance.cookingAllowed,
      'allowedCutIds': instance.allowedCutIds,
      'slots': instance.slots.map((e) => e.toJson()).toList(),
    };

const _$AdhaDayDtoMethodsEnumEnumMap = {
  AdhaDayDtoMethodsEnum.delivery: 'delivery',
  AdhaDayDtoMethodsEnum.pickup: 'pickup',
  AdhaDayDtoMethodsEnum.both: 'both',
  AdhaDayDtoMethodsEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};
