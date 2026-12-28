// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'pay_visit_booking_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PayVisitBookingDto _$PayVisitBookingDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('PayVisitBookingDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['method']);
      final val = PayVisitBookingDto(
        method: $checkedConvert(
          'method',
          (v) => $enumDecode(
            _$VisitPaymentMethodEnumMap,
            v,
            unknownValue: VisitPaymentMethod.unknownDefaultOpenApi,
          ),
        ),
        channel: $checkedConvert(
          'channel',
          (v) => $enumDecodeNullable(
            _$PayVisitBookingDtoChannelEnumEnumMap,
            v,
            unknownValue: PayVisitBookingDtoChannelEnum.unknownDefaultOpenApi,
          ),
        ),
        locale: $checkedConvert(
          'locale',
          (v) => $enumDecodeNullable(
            _$PayVisitBookingDtoLocaleEnumEnumMap,
            v,
            unknownValue: PayVisitBookingDtoLocaleEnum.unknownDefaultOpenApi,
          ),
        ),
      );
      return val;
    });

Map<String, dynamic> _$PayVisitBookingDtoToJson(PayVisitBookingDto instance) =>
    <String, dynamic>{
      'method': _$VisitPaymentMethodEnumMap[instance.method]!,
      'channel': ?_$PayVisitBookingDtoChannelEnumEnumMap[instance.channel],
      'locale': ?_$PayVisitBookingDtoLocaleEnumEnumMap[instance.locale],
    };

const _$VisitPaymentMethodEnumMap = {
  VisitPaymentMethod.mada: 'mada',
  VisitPaymentMethod.card: 'card',
  VisitPaymentMethod.wallet: 'wallet',
  VisitPaymentMethod.applepay: 'applepay',
  VisitPaymentMethod.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$PayVisitBookingDtoChannelEnumEnumMap = {
  PayVisitBookingDtoChannelEnum.app: 'app',
  PayVisitBookingDtoChannelEnum.web: 'web',
  PayVisitBookingDtoChannelEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$PayVisitBookingDtoLocaleEnumEnumMap = {
  PayVisitBookingDtoLocaleEnum.ar: 'ar',
  PayVisitBookingDtoLocaleEnum.en: 'en',
  PayVisitBookingDtoLocaleEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
