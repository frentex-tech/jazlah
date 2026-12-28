// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_visit_settings_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminVisitSettingsResponseDto _$AdminVisitSettingsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminVisitSettingsResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'defaultSlots',
      'maxVisitorsPerBooking',
      'bookingHorizonDays',
      'minLeadMinutes',
      'depositPayHours',
    ],
  );
  final val = AdminVisitSettingsResponseDto(
    defaultSlots: $checkedConvert(
      'defaultSlots',
      (v) => VisitWeekSlotsResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    maxVisitorsPerBooking: $checkedConvert(
      'maxVisitorsPerBooking',
      (v) => (v as num).toInt(),
    ),
    bookingHorizonDays: $checkedConvert(
      'bookingHorizonDays',
      (v) => (v as num).toInt(),
    ),
    minLeadMinutes: $checkedConvert(
      'minLeadMinutes',
      (v) => (v as num).toInt(),
    ),
    depositPayHours: $checkedConvert(
      'depositPayHours',
      (v) => (v as num).toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$AdminVisitSettingsResponseDtoToJson(
  AdminVisitSettingsResponseDto instance,
) => <String, dynamic>{
  'defaultSlots': instance.defaultSlots.toJson(),
  'maxVisitorsPerBooking': instance.maxVisitorsPerBooking,
  'bookingHorizonDays': instance.bookingHorizonDays,
  'minLeadMinutes': instance.minLeadMinutes,
  'depositPayHours': instance.depositPayHours,
};
