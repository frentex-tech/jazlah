// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_charity_contribution_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateCharityContributionDto _$CreateCharityContributionDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CreateCharityContributionDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['sacrificeId', 'shares', 'intention', 'paymentMethod'],
  );
  final val = CreateCharityContributionDto(
    sacrificeId: $checkedConvert('sacrificeId', (v) => v as String),
    shares: $checkedConvert('shares', (v) => (v as num).toInt()),
    intention: $checkedConvert(
      'intention',
      (v) => $enumDecode(
        _$CharityIntentionEnumMap,
        v,
        unknownValue: CharityIntention.unknownDefaultOpenApi,
      ),
    ),
    onBehalfOf: $checkedConvert('onBehalfOf', (v) => v as String?),
    paymentMethod: $checkedConvert(
      'paymentMethod',
      (v) => $enumDecode(
        _$PaymentMethodEnumMap,
        v,
        unknownValue: PaymentMethod.unknownDefaultOpenApi,
      ),
    ),
    channel: $checkedConvert(
      'channel',
      (v) => $enumDecodeNullable(
        _$CreateCharityContributionDtoChannelEnumEnumMap,
        v,
        unknownValue:
            CreateCharityContributionDtoChannelEnum.unknownDefaultOpenApi,
      ),
    ),
    locale: $checkedConvert(
      'locale',
      (v) => $enumDecodeNullable(
        _$CreateCharityContributionDtoLocaleEnumEnumMap,
        v,
        unknownValue:
            CreateCharityContributionDtoLocaleEnum.unknownDefaultOpenApi,
      ),
    ),
  );
  return val;
});

Map<String, dynamic> _$CreateCharityContributionDtoToJson(
  CreateCharityContributionDto instance,
) => <String, dynamic>{
  'sacrificeId': instance.sacrificeId,
  'shares': instance.shares,
  'intention': _$CharityIntentionEnumMap[instance.intention]!,
  'onBehalfOf': ?instance.onBehalfOf,
  'paymentMethod': _$PaymentMethodEnumMap[instance.paymentMethod]!,
  'channel':
      ?_$CreateCharityContributionDtoChannelEnumEnumMap[instance.channel],
  'locale': ?_$CreateCharityContributionDtoLocaleEnumEnumMap[instance.locale],
};

const _$CharityIntentionEnumMap = {
  CharityIntention.self: 'self',
  CharityIntention.onBehalf: 'on_behalf',
  CharityIntention.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$PaymentMethodEnumMap = {
  PaymentMethod.mada: 'mada',
  PaymentMethod.card: 'card',
  PaymentMethod.applepay: 'applepay',
  PaymentMethod.cod: 'cod',
  PaymentMethod.wallet: 'wallet',
  PaymentMethod.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$CreateCharityContributionDtoChannelEnumEnumMap = {
  CreateCharityContributionDtoChannelEnum.app: 'app',
  CreateCharityContributionDtoChannelEnum.web: 'web',
  CreateCharityContributionDtoChannelEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};

const _$CreateCharityContributionDtoLocaleEnumEnumMap = {
  CreateCharityContributionDtoLocaleEnum.ar: 'ar',
  CreateCharityContributionDtoLocaleEnum.en: 'en',
  CreateCharityContributionDtoLocaleEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
