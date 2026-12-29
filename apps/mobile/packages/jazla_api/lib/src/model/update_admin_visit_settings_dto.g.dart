// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'update_admin_visit_settings_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

UpdateAdminVisitSettingsDto _$UpdateAdminVisitSettingsDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('UpdateAdminVisitSettingsDto', json, ($checkedConvert) {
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
  final val = UpdateAdminVisitSettingsDto(
    defaultSlots: $checkedConvert(
      'defaultSlots',
      (v) => VisitWeekSlotsDto.fromJson(v as Map<String, dynamic>),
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

Map<String, dynamic> _$UpdateAdminVisitSettingsDtoToJson(
  UpdateAdminVisitSettingsDto instance,
) => <String, dynamic>{
  'defaultSlots': instance.defaultSlots.toJson(),
  'maxVisitorsPerBooking': instance.maxVisitorsPerBooking,
  'bookingHorizonDays': instance.bookingHorizonDays,
  'minLeadMinutes': instance.minLeadMinutes,
  'depositPayHours': instance.depositPayHours,
};
