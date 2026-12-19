// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'finance_settings_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FinanceSettingsResponseDto _$FinanceSettingsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FinanceSettingsResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['defaultCommissionBasisPoints', 'payoutDay'],
  );
  final val = FinanceSettingsResponseDto(
    defaultCommissionBasisPoints: $checkedConvert(
      'defaultCommissionBasisPoints',
      (v) => (v as num).toInt(),
    ),
    payoutDay: $checkedConvert(
      'payoutDay',
      (v) => $enumDecode(
        _$FinanceSettingsResponseDtoPayoutDayEnumEnumMap,
        v,
        unknownValue:
            FinanceSettingsResponseDtoPayoutDayEnum.unknownDefaultOpenApi,
      ),
    ),
  );
  return val;
});

Map<String, dynamic> _$FinanceSettingsResponseDtoToJson(
  FinanceSettingsResponseDto instance,
) => <String, dynamic>{
  'defaultCommissionBasisPoints': instance.defaultCommissionBasisPoints,
  'payoutDay':
      _$FinanceSettingsResponseDtoPayoutDayEnumEnumMap[instance.payoutDay]!,
};

const _$FinanceSettingsResponseDtoPayoutDayEnumEnumMap = {
  FinanceSettingsResponseDtoPayoutDayEnum.sunday: 'sunday',
  FinanceSettingsResponseDtoPayoutDayEnum.monday: 'monday',
  FinanceSettingsResponseDtoPayoutDayEnum.tuesday: 'tuesday',
  FinanceSettingsResponseDtoPayoutDayEnum.wednesday: 'wednesday',
  FinanceSettingsResponseDtoPayoutDayEnum.thursday: 'thursday',
  FinanceSettingsResponseDtoPayoutDayEnum.friday: 'friday',
  FinanceSettingsResponseDtoPayoutDayEnum.saturday: 'saturday',
  FinanceSettingsResponseDtoPayoutDayEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
