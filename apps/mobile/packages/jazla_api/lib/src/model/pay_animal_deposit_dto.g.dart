// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'pay_animal_deposit_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PayAnimalDepositDto _$PayAnimalDepositDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('PayAnimalDepositDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['method']);
      final val = PayAnimalDepositDto(
        method: $checkedConvert(
          'method',
          (v) => $enumDecode(
            _$AnimalDepositMethodEnumMap,
            v,
            unknownValue: AnimalDepositMethod.unknownDefaultOpenApi,
          ),
        ),
        channel: $checkedConvert(
          'channel',
          (v) => $enumDecodeNullable(
            _$PaymentChannelEnumMap,
            v,
            unknownValue: PaymentChannel.unknownDefaultOpenApi,
          ),
        ),
        locale: $checkedConvert(
          'locale',
          (v) => $enumDecodeNullable(
            _$PaymentLocaleEnumMap,
            v,
            unknownValue: PaymentLocale.unknownDefaultOpenApi,
          ),
        ),
      );
      return val;
    });

Map<String, dynamic> _$PayAnimalDepositDtoToJson(
  PayAnimalDepositDto instance,
) => <String, dynamic>{
  'method': _$AnimalDepositMethodEnumMap[instance.method]!,
  'channel': ?_$PaymentChannelEnumMap[instance.channel],
  'locale': ?_$PaymentLocaleEnumMap[instance.locale],
};

const _$AnimalDepositMethodEnumMap = {
  AnimalDepositMethod.mada: 'mada',
  AnimalDepositMethod.card: 'card',
  AnimalDepositMethod.wallet: 'wallet',
  AnimalDepositMethod.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$PaymentChannelEnumMap = {
  PaymentChannel.app: 'app',
  PaymentChannel.web: 'web',
  PaymentChannel.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$PaymentLocaleEnumMap = {
  PaymentLocale.ar: 'ar',
  PaymentLocale.en: 'en',
  PaymentLocale.unknownDefaultOpenApi: 'unknown_default_open_api',
};
