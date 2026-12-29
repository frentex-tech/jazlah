// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'vendor_visit_calendar_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VendorVisitCalendarResponseDto _$VendorVisitCalendarResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VendorVisitCalendarResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['days']);
  final val = VendorVisitCalendarResponseDto(
    days: $checkedConvert(
      'days',
      (v) => (v as List<dynamic>)
          .map(
            (e) =>
                VisitCalendarDayResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$VendorVisitCalendarResponseDtoToJson(
  VendorVisitCalendarResponseDto instance,
) => <String, dynamic>{'days': instance.days.map((e) => e.toJson()).toList()};
