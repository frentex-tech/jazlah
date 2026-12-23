// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'checkout_day_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CheckoutDayResponseDto _$CheckoutDayResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CheckoutDayResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'date',
      'isAvailable',
      'reason',
      'window',
      'label',
      'hijriDay',
      'slots',
    ],
  );
  final val = CheckoutDayResponseDto(
    date: $checkedConvert('date', (v) => v as String),
    isAvailable: $checkedConvert('isAvailable', (v) => v as bool),
    reason: $checkedConvert(
      'reason',
      (v) => $enumDecodeNullable(
        _$CheckoutDayResponseDtoReasonEnumEnumMap,
        v,
        unknownValue: CheckoutDayResponseDtoReasonEnum.unknownDefaultOpenApi,
      ),
    ),
    window: $checkedConvert(
      'window',
      (v) =>
          v == null ? null : TimeWindowDto.fromJson(v as Map<String, dynamic>),
    ),
    label: $checkedConvert(
      'label',
      (v) => v == null
          ? null
          : LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    hijriDay: $checkedConvert('hijriDay', (v) => (v as num?)?.toInt()),
    slots: $checkedConvert(
      'slots',
      (v) => (v as List<dynamic>?)
          ?.map(
            (e) => CheckoutSlotResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$CheckoutDayResponseDtoToJson(
  CheckoutDayResponseDto instance,
) => <String, dynamic>{
  'date': instance.date,
  'isAvailable': instance.isAvailable,
  'reason': _$CheckoutDayResponseDtoReasonEnumEnumMap[instance.reason],
  'window': instance.window?.toJson(),
  'label': instance.label?.toJson(),
  'hijriDay': instance.hijriDay,
  'slots': instance.slots?.map((e) => e.toJson()).toList(),
};

const _$CheckoutDayResponseDtoReasonEnumEnumMap = {
  CheckoutDayResponseDtoReasonEnum.PAST_CUTOFF: 'PAST_CUTOFF',
  CheckoutDayResponseDtoReasonEnum.CLOSED: 'CLOSED',
  CheckoutDayResponseDtoReasonEnum.FULL: 'FULL',
  CheckoutDayResponseDtoReasonEnum.OUTSIDE_HORIZON: 'OUTSIDE_HORIZON',
  CheckoutDayResponseDtoReasonEnum.VENDOR_CLOSED: 'VENDOR_CLOSED',
  CheckoutDayResponseDtoReasonEnum.CUT_NOT_ALLOWED: 'CUT_NOT_ALLOWED',
  CheckoutDayResponseDtoReasonEnum.COOKING_NOT_ALLOWED: 'COOKING_NOT_ALLOWED',
  CheckoutDayResponseDtoReasonEnum.NOT_SEASON_DAY: 'NOT_SEASON_DAY',
  CheckoutDayResponseDtoReasonEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
