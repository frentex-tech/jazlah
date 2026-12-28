// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'cancel_my_visit_booking_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CancelMyVisitBookingDto _$CancelMyVisitBookingDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CancelMyVisitBookingDto', json, ($checkedConvert) {
  final val = CancelMyVisitBookingDto(
    reason: $checkedConvert('reason', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$CancelMyVisitBookingDtoToJson(
  CancelMyVisitBookingDto instance,
) => <String, dynamic>{'reason': ?instance.reason};
