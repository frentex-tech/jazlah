// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'public_adha_day_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PublicAdhaDayResponseDto _$PublicAdhaDayResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PublicAdhaDayResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'date',
      'label',
      'hijriDay',
      'methods',
      'cookingAllowed',
      'slots',
    ],
  );
  final val = PublicAdhaDayResponseDto(
    date: $checkedConvert('date', (v) => v as String),
    label: $checkedConvert(
      'label',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    hijriDay: $checkedConvert('hijriDay', (v) => (v as num).toInt()),
    methods: $checkedConvert(
      'methods',
      (v) => $enumDecode(
        _$PublicAdhaDayResponseDtoMethodsEnumEnumMap,
        v,
        unknownValue: PublicAdhaDayResponseDtoMethodsEnum.unknownDefaultOpenApi,
      ),
    ),
    cookingAllowed: $checkedConvert('cookingAllowed', (v) => v as bool),
    slots: $checkedConvert(
      'slots',
      (v) => (v as List<dynamic>)
          .map(
            (e) =>
                PublicAdhaSlotResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$PublicAdhaDayResponseDtoToJson(
  PublicAdhaDayResponseDto instance,
) => <String, dynamic>{
  'date': instance.date,
  'label': instance.label.toJson(),
  'hijriDay': instance.hijriDay,
  'methods': _$PublicAdhaDayResponseDtoMethodsEnumEnumMap[instance.methods]!,
  'cookingAllowed': instance.cookingAllowed,
  'slots': instance.slots.map((e) => e.toJson()).toList(),
};

const _$PublicAdhaDayResponseDtoMethodsEnumEnumMap = {
  PublicAdhaDayResponseDtoMethodsEnum.delivery: 'delivery',
  PublicAdhaDayResponseDtoMethodsEnum.pickup: 'pickup',
  PublicAdhaDayResponseDtoMethodsEnum.both: 'both',
  PublicAdhaDayResponseDtoMethodsEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
