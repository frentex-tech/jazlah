// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'visit_calendar_day_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VisitCalendarDayResponseDto _$VisitCalendarDayResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VisitCalendarDayResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'date',
      'source',
      'closed',
      'slots',
      'keptBookings',
      'bookings',
    ],
  );
  final val = VisitCalendarDayResponseDto(
    date: $checkedConvert('date', (v) => v as String),
    source_: $checkedConvert(
      'source',
      (v) => $enumDecode(
        _$VisitCalendarDayResponseDtoSource_EnumEnumMap,
        v,
        unknownValue:
            VisitCalendarDayResponseDtoSource_Enum.unknownDefaultOpenApi,
      ),
    ),
    closed: $checkedConvert('closed', (v) => v as bool),
    slots: $checkedConvert(
      'slots',
      (v) => (v as List<dynamic>)
          .map(
            (e) => VisitCalendarSlotResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
    keptBookings: $checkedConvert('keptBookings', (v) => (v as num).toInt()),
    bookings: $checkedConvert('bookings', (v) => (v as num).toInt()),
  );
  return val;
}, fieldKeyMap: const {'source_': 'source'});

Map<String, dynamic> _$VisitCalendarDayResponseDtoToJson(
  VisitCalendarDayResponseDto instance,
) => <String, dynamic>{
  'date': instance.date,
  'source': _$VisitCalendarDayResponseDtoSource_EnumEnumMap[instance.source_]!,
  'closed': instance.closed,
  'slots': instance.slots.map((e) => e.toJson()).toList(),
  'keptBookings': instance.keptBookings,
  'bookings': instance.bookings,
};

const _$VisitCalendarDayResponseDtoSource_EnumEnumMap = {
  VisitCalendarDayResponseDtoSource_Enum.date: 'date',
  VisitCalendarDayResponseDtoSource_Enum.weekday: 'weekday',
  VisitCalendarDayResponseDtoSource_Enum.default_: 'default',
  VisitCalendarDayResponseDtoSource_Enum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
