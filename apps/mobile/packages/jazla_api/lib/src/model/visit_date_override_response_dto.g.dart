// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'visit_date_override_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VisitDateOverrideResponseDto _$VisitDateOverrideResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VisitDateOverrideResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['date', 'closed', 'slots', 'keptBookings'],
  );
  final val = VisitDateOverrideResponseDto(
    date: $checkedConvert('date', (v) => v as String),
    closed: $checkedConvert('closed', (v) => v as bool),
    slots: $checkedConvert(
      'slots',
      (v) => (v as List<dynamic>)
          .map((e) => VisitSlotResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    keptBookings: $checkedConvert('keptBookings', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$VisitDateOverrideResponseDtoToJson(
  VisitDateOverrideResponseDto instance,
) => <String, dynamic>{
  'date': instance.date,
  'closed': instance.closed,
  'slots': instance.slots.map((e) => e.toJson()).toList(),
  'keptBookings': instance.keptBookings,
};
