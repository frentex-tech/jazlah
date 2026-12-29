// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cancel_vendor_visit_booking_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CancelVendorVisitBookingDto _$CancelVendorVisitBookingDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CancelVendorVisitBookingDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['reason']);
  final val = CancelVendorVisitBookingDto(
    reason: $checkedConvert('reason', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$CancelVendorVisitBookingDtoToJson(
  CancelVendorVisitBookingDto instance,
) => <String, dynamic>{'reason': instance.reason};
