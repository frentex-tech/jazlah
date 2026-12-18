// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'place_order_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PlaceOrderDto _$PlaceOrderDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('PlaceOrderDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['paymentMethod']);
      final val = PlaceOrderDto(
        channel: $checkedConvert(
          'channel',
          (v) => $enumDecodeNullable(
            _$PlaceOrderDtoChannelEnumEnumMap,
            v,
            unknownValue: PlaceOrderDtoChannelEnum.unknownDefaultOpenApi,
          ),
        ),
        locale: $checkedConvert(
          'locale',
          (v) => $enumDecodeNullable(
            _$PlaceOrderDtoLocaleEnumEnumMap,
            v,
            unknownValue: PlaceOrderDtoLocaleEnum.unknownDefaultOpenApi,
          ),
        ),
        paymentMethod: $checkedConvert(
          'paymentMethod',
          (v) => $enumDecode(
            _$PaymentMethodEnumMap,
            v,
            unknownValue: PaymentMethod.unknownDefaultOpenApi,
          ),
        ),
        walletAmountHalalas: $checkedConvert(
          'walletAmountHalalas',
          (v) => (v as num?)?.toInt(),
        ),
        pointsToRedeem: $checkedConvert(
          'pointsToRedeem',
          (v) => (v as num?)?.toInt(),
        ),
        notes: $checkedConvert('notes', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$PlaceOrderDtoToJson(PlaceOrderDto instance) =>
    <String, dynamic>{
      'channel': ?_$PlaceOrderDtoChannelEnumEnumMap[instance.channel],
      'locale': ?_$PlaceOrderDtoLocaleEnumEnumMap[instance.locale],
      'paymentMethod': _$PaymentMethodEnumMap[instance.paymentMethod]!,
      'walletAmountHalalas': ?instance.walletAmountHalalas,
      'pointsToRedeem': ?instance.pointsToRedeem,
      'notes': ?instance.notes,
    };

const _$PlaceOrderDtoChannelEnumEnumMap = {
  PlaceOrderDtoChannelEnum.app: 'app',
  PlaceOrderDtoChannelEnum.web: 'web',
  PlaceOrderDtoChannelEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$PlaceOrderDtoLocaleEnumEnumMap = {
  PlaceOrderDtoLocaleEnum.ar: 'ar',
  PlaceOrderDtoLocaleEnum.en: 'en',
  PlaceOrderDtoLocaleEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$PaymentMethodEnumMap = {
  PaymentMethod.mada: 'mada',
  PaymentMethod.card: 'card',
  PaymentMethod.applepay: 'applepay',
  PaymentMethod.cod: 'cod',
  PaymentMethod.wallet: 'wallet',
  PaymentMethod.unknownDefaultOpenApi: 'unknown_default_open_api',
};
