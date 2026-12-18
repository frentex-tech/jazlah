// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'charity_settings_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CharitySettingsResponseDto _$CharitySettingsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CharitySettingsResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'autoOpenNext',
      'nextAnimal',
      'nextTotalShares',
      'nextPriceHalalasPerShare',
      'maxSharesPerContribution',
    ],
  );
  final val = CharitySettingsResponseDto(
    autoOpenNext: $checkedConvert('autoOpenNext', (v) => v as bool),
    nextAnimal: $checkedConvert(
      'nextAnimal',
      (v) => $enumDecode(
        _$CharityAnimalEnumMap,
        v,
        unknownValue: CharityAnimal.unknownDefaultOpenApi,
      ),
    ),
    nextTotalShares: $checkedConvert(
      'nextTotalShares',
      (v) => (v as num).toInt(),
    ),
    nextPriceHalalasPerShare: $checkedConvert(
      'nextPriceHalalasPerShare',
      (v) => (v as num).toInt(),
    ),
    maxSharesPerContribution: $checkedConvert(
      'maxSharesPerContribution',
      (v) => (v as num).toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$CharitySettingsResponseDtoToJson(
  CharitySettingsResponseDto instance,
) => <String, dynamic>{
  'autoOpenNext': instance.autoOpenNext,
  'nextAnimal': _$CharityAnimalEnumMap[instance.nextAnimal]!,
  'nextTotalShares': instance.nextTotalShares,
  'nextPriceHalalasPerShare': instance.nextPriceHalalasPerShare,
  'maxSharesPerContribution': instance.maxSharesPerContribution,
};

const _$CharityAnimalEnumMap = {
  CharityAnimal.camel: 'camel',
  CharityAnimal.cow: 'cow',
  CharityAnimal.sheep: 'sheep',
  CharityAnimal.unknownDefaultOpenApi: 'unknown_default_open_api',
};
