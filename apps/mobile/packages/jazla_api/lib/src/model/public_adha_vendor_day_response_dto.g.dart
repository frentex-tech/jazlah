// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'public_adha_vendor_day_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PublicAdhaVendorDayResponseDto _$PublicAdhaVendorDayResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PublicAdhaVendorDayResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'date',
      'label',
      'hijriDay',
      'methods',
      'cookingAllowed',
      'capacity',
      'remaining',
      'isAvailable',
      'slots',
      'cuts',
    ],
  );
  final val = PublicAdhaVendorDayResponseDto(
    date: $checkedConvert('date', (v) => v as String),
    label: $checkedConvert(
      'label',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    hijriDay: $checkedConvert('hijriDay', (v) => (v as num).toInt()),
    methods: $checkedConvert(
      'methods',
      (v) => $enumDecode(
        _$PublicAdhaVendorDayResponseDtoMethodsEnumEnumMap,
        v,
        unknownValue:
            PublicAdhaVendorDayResponseDtoMethodsEnum.unknownDefaultOpenApi,
      ),
    ),
    cookingAllowed: $checkedConvert('cookingAllowed', (v) => v as bool),
    capacity: $checkedConvert('capacity', (v) => (v as num).toInt()),
    remaining: $checkedConvert('remaining', (v) => (v as num).toInt()),
    isAvailable: $checkedConvert('isAvailable', (v) => v as bool),
    slots: $checkedConvert(
      'slots',
      (v) => (v as List<dynamic>)
          .map(
            (e) =>
                AdhaVendorSlotResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    cuts: $checkedConvert(
      'cuts',
      (v) => (v as List<dynamic>)
          .map((e) => AdhaDayCutResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$PublicAdhaVendorDayResponseDtoToJson(
  PublicAdhaVendorDayResponseDto instance,
) => <String, dynamic>{
  'date': instance.date,
  'label': instance.label.toJson(),
  'hijriDay': instance.hijriDay,
  'methods':
      _$PublicAdhaVendorDayResponseDtoMethodsEnumEnumMap[instance.methods]!,
  'cookingAllowed': instance.cookingAllowed,
  'capacity': instance.capacity,
  'remaining': instance.remaining,
  'isAvailable': instance.isAvailable,
  'slots': instance.slots.map((e) => e.toJson()).toList(),
  'cuts': instance.cuts.map((e) => e.toJson()).toList(),
};

const _$PublicAdhaVendorDayResponseDtoMethodsEnumEnumMap = {
  PublicAdhaVendorDayResponseDtoMethodsEnum.delivery: 'delivery',
  PublicAdhaVendorDayResponseDtoMethodsEnum.pickup: 'pickup',
  PublicAdhaVendorDayResponseDtoMethodsEnum.both: 'both',
  PublicAdhaVendorDayResponseDtoMethodsEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
