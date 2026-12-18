// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_charity_settings_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdateCharitySettingsDto _$UpdateCharitySettingsDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('UpdateCharitySettingsDto', json, ($checkedConvert) {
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
  final val = UpdateCharitySettingsDto(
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

Map<String, dynamic> _$UpdateCharitySettingsDtoToJson(
  UpdateCharitySettingsDto instance,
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
