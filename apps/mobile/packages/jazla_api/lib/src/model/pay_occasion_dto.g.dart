// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'pay_occasion_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PayOccasionDto _$PayOccasionDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('PayOccasionDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['part', 'method']);
      final val = PayOccasionDto(
        part_: $checkedConvert(
          'part',
          (v) => $enumDecode(
            _$OccasionPayPartEnumMap,
            v,
            unknownValue: OccasionPayPart.unknownDefaultOpenApi,
          ),
        ),
        method: $checkedConvert(
          'method',
          (v) => $enumDecode(
            _$OccasionOnlineMethodEnumMap,
            v,
            unknownValue: OccasionOnlineMethod.unknownDefaultOpenApi,
          ),
        ),
        channel: $checkedConvert(
          'channel',
          (v) => $enumDecodeNullable(
            _$PayOccasionDtoChannelEnumEnumMap,
            v,
            unknownValue: PayOccasionDtoChannelEnum.unknownDefaultOpenApi,
          ),
        ),
        locale: $checkedConvert(
          'locale',
          (v) => $enumDecodeNullable(
            _$PayOccasionDtoLocaleEnumEnumMap,
            v,
            unknownValue: PayOccasionDtoLocaleEnum.unknownDefaultOpenApi,
          ),
        ),
      );
      return val;
    }, fieldKeyMap: const {'part_': 'part'});

Map<String, dynamic> _$PayOccasionDtoToJson(PayOccasionDto instance) =>
    <String, dynamic>{
      'part': _$OccasionPayPartEnumMap[instance.part_]!,
      'method': _$OccasionOnlineMethodEnumMap[instance.method]!,
      'channel': ?_$PayOccasionDtoChannelEnumEnumMap[instance.channel],
      'locale': ?_$PayOccasionDtoLocaleEnumEnumMap[instance.locale],
    };

const _$OccasionPayPartEnumMap = {
  OccasionPayPart.deposit: 'deposit',
  OccasionPayPart.full: 'full',
  OccasionPayPart.balance: 'balance',
  OccasionPayPart.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$OccasionOnlineMethodEnumMap = {
  OccasionOnlineMethod.mada: 'mada',
  OccasionOnlineMethod.card: 'card',
  OccasionOnlineMethod.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$PayOccasionDtoChannelEnumEnumMap = {
  PayOccasionDtoChannelEnum.app: 'app',
  PayOccasionDtoChannelEnum.web: 'web',
  PayOccasionDtoChannelEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$PayOccasionDtoLocaleEnumEnumMap = {
  PayOccasionDtoLocaleEnum.ar: 'ar',
  PayOccasionDtoLocaleEnum.en: 'en',
  PayOccasionDtoLocaleEnum.unknownDefaultOpenApi: 'unknown_default_open_api',
};
