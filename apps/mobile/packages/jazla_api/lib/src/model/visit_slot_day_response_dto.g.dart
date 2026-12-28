// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'visit_slot_day_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VisitSlotDayResponseDto _$VisitSlotDayResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VisitSlotDayResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['date', 'closed', 'slots']);
  final val = VisitSlotDayResponseDto(
    date: $checkedConvert('date', (v) => v as String),
    closed: $checkedConvert('closed', (v) => v as bool),
    slots: $checkedConvert(
      'slots',
      (v) => (v as List<dynamic>)
          .map(
            (e) => VisitDaySlotResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$VisitSlotDayResponseDtoToJson(
  VisitSlotDayResponseDto instance,
) => <String, dynamic>{
  'date': instance.date,
  'closed': instance.closed,
  'slots': instance.slots.map((e) => e.toJson()).toList(),
};
