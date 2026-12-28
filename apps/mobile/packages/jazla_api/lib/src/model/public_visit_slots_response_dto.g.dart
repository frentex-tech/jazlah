// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'public_visit_slots_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PublicVisitSlotsResponseDto _$PublicVisitSlotsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PublicVisitSlotsResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'vendorId',
      'visitFeeHalalas',
      'feeCreditAvailable',
      'maxVisitorsPerBooking',
      'days',
    ],
  );
  final val = PublicVisitSlotsResponseDto(
    vendorId: $checkedConvert('vendorId', (v) => v as String),
    visitFeeHalalas: $checkedConvert(
      'visitFeeHalalas',
      (v) => (v as num).toInt(),
    ),
    feeCreditAvailable: $checkedConvert('feeCreditAvailable', (v) => v as bool),
    maxVisitorsPerBooking: $checkedConvert(
      'maxVisitorsPerBooking',
      (v) => (v as num).toInt(),
    ),
    days: $checkedConvert(
      'days',
      (v) => (v as List<dynamic>)
          .map(
            (e) => VisitSlotDayResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$PublicVisitSlotsResponseDtoToJson(
  PublicVisitSlotsResponseDto instance,
) => <String, dynamic>{
  'vendorId': instance.vendorId,
  'visitFeeHalalas': instance.visitFeeHalalas,
  'feeCreditAvailable': instance.feeCreditAvailable,
  'maxVisitorsPerBooking': instance.maxVisitorsPerBooking,
  'days': instance.days.map((e) => e.toJson()).toList(),
};
