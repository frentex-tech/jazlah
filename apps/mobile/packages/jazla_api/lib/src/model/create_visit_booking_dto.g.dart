// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_visit_booking_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateVisitBookingDto _$CreateVisitBookingDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CreateVisitBookingDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['vendorId', 'date', 'start', 'visitors'],
  );
  final val = CreateVisitBookingDto(
    vendorId: $checkedConvert('vendorId', (v) => v as String),
    date: $checkedConvert('date', (v) => v as String),
    start: $checkedConvert('start', (v) => v as String),
    visitors: $checkedConvert('visitors', (v) => v as num),
    method: $checkedConvert(
      'method',
      (v) => $enumDecodeNullable(
        _$VisitPaymentMethodEnumMap,
        v,
        unknownValue: VisitPaymentMethod.unknownDefaultOpenApi,
      ),
    ),
    channel: $checkedConvert(
      'channel',
      (v) => $enumDecodeNullable(
        _$CreateVisitBookingDtoChannelEnumEnumMap,
        v,
        unknownValue: CreateVisitBookingDtoChannelEnum.unknownDefaultOpenApi,
      ),
    ),
    locale: $checkedConvert(
      'locale',
      (v) => $enumDecodeNullable(
        _$CreateVisitBookingDtoLocaleEnumEnumMap,
        v,
        unknownValue: CreateVisitBookingDtoLocaleEnum.unknownDefaultOpenApi,
      ),
    ),
  );
  return val;
});

Map<String, dynamic> _$CreateVisitBookingDtoToJson(
  CreateVisitBookingDto instance,
) => <String, dynamic>{
  'vendorId': instance.vendorId,
  'date': instance.date,
  'start': instance.start,
  'visitors': instance.visitors,
  'method': ?_$VisitPaymentMethodEnumMap[instance.method],
  'channel': ?_$CreateVisitBookingDtoChannelEnumEnumMap[instance.channel],
  'locale': ?_$CreateVisitBookingDtoLocaleEnumEnumMap[instance.locale],
};

const _$VisitPaymentMethodEnumMap = {
  VisitPaymentMethod.mada: 'mada',
  VisitPaymentMethod.card: 'card',
  VisitPaymentMethod.wallet: 'wallet',
  VisitPaymentMethod.applepay: 'applepay',
  VisitPaymentMethod.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$CreateVisitBookingDtoChannelEnumEnumMap = {
  CreateVisitBookingDtoChannelEnum.app: 'app',
  CreateVisitBookingDtoChannelEnum.web: 'web',
  CreateVisitBookingDtoChannelEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$CreateVisitBookingDtoLocaleEnumEnumMap = {
  CreateVisitBookingDtoLocaleEnum.ar: 'ar',
  CreateVisitBookingDtoLocaleEnum.en: 'en',
  CreateVisitBookingDtoLocaleEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
