// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_finance_settings_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdateFinanceSettingsDto _$UpdateFinanceSettingsDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('UpdateFinanceSettingsDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['defaultCommissionBasisPoints', 'payoutDay'],
  );
  final val = UpdateFinanceSettingsDto(
    defaultCommissionBasisPoints: $checkedConvert(
      'defaultCommissionBasisPoints',
      (v) => (v as num).toInt(),
    ),
    payoutDay: $checkedConvert(
      'payoutDay',
      (v) => $enumDecode(
        _$UpdateFinanceSettingsDtoPayoutDayEnumEnumMap,
        v,
        unknownValue:
            UpdateFinanceSettingsDtoPayoutDayEnum.unknownDefaultOpenApi,
      ),
    ),
    minPayoutHalalas: $checkedConvert(
      'minPayoutHalalas',
      (v) => (v as num?)?.toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$UpdateFinanceSettingsDtoToJson(
  UpdateFinanceSettingsDto instance,
) => <String, dynamic>{
  'defaultCommissionBasisPoints': instance.defaultCommissionBasisPoints,
  'payoutDay':
      _$UpdateFinanceSettingsDtoPayoutDayEnumEnumMap[instance.payoutDay]!,
  'minPayoutHalalas': ?instance.minPayoutHalalas,
};

const _$UpdateFinanceSettingsDtoPayoutDayEnumEnumMap = {
  UpdateFinanceSettingsDtoPayoutDayEnum.sunday: 'sunday',
  UpdateFinanceSettingsDtoPayoutDayEnum.monday: 'monday',
  UpdateFinanceSettingsDtoPayoutDayEnum.tuesday: 'tuesday',
  UpdateFinanceSettingsDtoPayoutDayEnum.wednesday: 'wednesday',
  UpdateFinanceSettingsDtoPayoutDayEnum.thursday: 'thursday',
  UpdateFinanceSettingsDtoPayoutDayEnum.friday: 'friday',
  UpdateFinanceSettingsDtoPayoutDayEnum.saturday: 'saturday',
  UpdateFinanceSettingsDtoPayoutDayEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
