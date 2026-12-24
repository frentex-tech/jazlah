// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vendor_schedule_day_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VendorScheduleDayResponseDto _$VendorScheduleDayResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VendorScheduleDayResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'date',
      'isOpen',
      'isException',
      'platformClosed',
      'ordersBooked',
      'ordersLimit',
    ],
  );
  final val = VendorScheduleDayResponseDto(
    date: $checkedConvert('date', (v) => v as String),
    isOpen: $checkedConvert('isOpen', (v) => v as bool),
    isException: $checkedConvert('isException', (v) => v as bool),
    platformClosed: $checkedConvert(
      'platformClosed',
      (v) => $enumDecodeNullable(
        _$VendorScheduleDayResponseDtoPlatformClosedEnumEnumMap,
        v,
        unknownValue: VendorScheduleDayResponseDtoPlatformClosedEnum
            .unknownDefaultOpenApi,
      ),
    ),
    ordersBooked: $checkedConvert('ordersBooked', (v) => (v as num).toInt()),
    ordersLimit: $checkedConvert('ordersLimit', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$VendorScheduleDayResponseDtoToJson(
  VendorScheduleDayResponseDto instance,
) => <String, dynamic>{
  'date': instance.date,
  'isOpen': instance.isOpen,
  'isException': instance.isException,
  'platformClosed':
      _$VendorScheduleDayResponseDtoPlatformClosedEnumEnumMap[instance
          .platformClosed],
  'ordersBooked': instance.ordersBooked,
  'ordersLimit': instance.ordersLimit,
};

const _$VendorScheduleDayResponseDtoPlatformClosedEnumEnumMap = {
  VendorScheduleDayResponseDtoPlatformClosedEnum.delivery: 'delivery',
  VendorScheduleDayResponseDtoPlatformClosedEnum.pickup: 'pickup',
  VendorScheduleDayResponseDtoPlatformClosedEnum.both: 'both',
  VendorScheduleDayResponseDtoPlatformClosedEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
