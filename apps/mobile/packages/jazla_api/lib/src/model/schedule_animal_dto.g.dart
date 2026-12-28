// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'schedule_animal_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ScheduleAnimalDto _$ScheduleAnimalDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ScheduleAnimalDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['fulfilment', 'paymentMethod']);
      final val = ScheduleAnimalDto(
        fulfilment: $checkedConvert(
          'fulfilment',
          (v) => AnimalFulfilmentInputDto.fromJson(v as Map<String, dynamic>),
        ),
        cuttingStyleId: $checkedConvert('cuttingStyleId', (v) => v as String?),
        packaging: $checkedConvert(
          'packaging',
          (v) => $enumDecodeNullable(
            _$ProductPackagingEnumMap,
            v,
            unknownValue: ProductPackaging.unknownDefaultOpenApi,
          ),
        ),
        exclusionItemIds: $checkedConvert(
          'exclusionItemIds',
          (v) => (v as List<dynamic>?)?.map((e) => e as String).toList(),
        ),
        notes: $checkedConvert('notes', (v) => v as String?),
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

Map<String, dynamic> _$ScheduleAnimalDtoToJson(ScheduleAnimalDto instance) =>
    <String, dynamic>{
      'fulfilment': instance.fulfilment.toJson(),
      'cuttingStyleId': ?instance.cuttingStyleId,
      'packaging': ?_$ProductPackagingEnumMap[instance.packaging],
      'exclusionItemIds': ?instance.exclusionItemIds,
      'notes': ?instance.notes,
      'paymentMethod': _$PaymentMethodEnumMap[instance.paymentMethod]!,
      'walletAmountHalalas': ?instance.walletAmountHalalas,
      'channel': ?_$PaymentChannelEnumMap[instance.channel],
      'locale': ?_$PaymentLocaleEnumMap[instance.locale],
    };

const _$ProductPackagingEnumMap = {
  ProductPackaging.trays: 'trays',
  ProductPackaging.bags: 'bags',
  ProductPackaging.vacuum: 'vacuum',
  ProductPackaging.none: 'none',
  ProductPackaging.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$PaymentMethodEnumMap = {
  PaymentMethod.mada: 'mada',
  PaymentMethod.card: 'card',
  PaymentMethod.applepay: 'applepay',
  PaymentMethod.cod: 'cod',
  PaymentMethod.wallet: 'wallet',
  PaymentMethod.unknownDefaultOpenApi: 'unknown_default_open_api',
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
