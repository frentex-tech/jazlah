// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'adha_board_day_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdhaBoardDayResponseDto _$AdhaBoardDayResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdhaBoardDayResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'date',
      'label',
      'hijriDay',
      'booked',
      'capacity',
      'percent',
      'status',
      'slots',
      'vendors',
    ],
  );
  final val = AdhaBoardDayResponseDto(
    date: $checkedConvert('date', (v) => v as String),
    label: $checkedConvert(
      'label',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    hijriDay: $checkedConvert('hijriDay', (v) => (v as num).toInt()),
    booked: $checkedConvert('booked', (v) => (v as num).toInt()),
    capacity: $checkedConvert('capacity', (v) => (v as num).toInt()),
    percent: $checkedConvert('percent', (v) => (v as num).toInt()),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$AdhaBoardDayResponseDtoStatusEnumEnumMap,
        v,
        unknownValue: AdhaBoardDayResponseDtoStatusEnum.unknownDefaultOpenApi,
      ),
    ),
    slots: $checkedConvert(
      'slots',
      (v) => (v as List<dynamic>)
          .map(
            (e) => AdhaBoardSlotResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    vendors: $checkedConvert(
      'vendors',
      (v) => (v as List<dynamic>)
          .map(
            (e) =>
                AdhaBoardVendorResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$AdhaBoardDayResponseDtoToJson(
  AdhaBoardDayResponseDto instance,
) => <String, dynamic>{
  'date': instance.date,
  'label': instance.label.toJson(),
  'hijriDay': instance.hijriDay,
  'booked': instance.booked,
  'capacity': instance.capacity,
  'percent': instance.percent,
  'status': _$AdhaBoardDayResponseDtoStatusEnumEnumMap[instance.status]!,
  'slots': instance.slots.map((e) => e.toJson()).toList(),
  'vendors': instance.vendors.map((e) => e.toJson()).toList(),
};

const _$AdhaBoardDayResponseDtoStatusEnumEnumMap = {
  AdhaBoardDayResponseDtoStatusEnum.available: 'available',
  AdhaBoardDayResponseDtoStatusEnum.almostFull: 'almost_full',
  AdhaBoardDayResponseDtoStatusEnum.full: 'full',
  AdhaBoardDayResponseDtoStatusEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
