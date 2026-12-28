// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'visit_booking_customer_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VisitBookingCustomerResponseDto _$VisitBookingCustomerResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VisitBookingCustomerResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'name', 'phone']);
  final val = VisitBookingCustomerResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert('name', (v) => v as String?),
    phone: $checkedConvert('phone', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$VisitBookingCustomerResponseDtoToJson(
  VisitBookingCustomerResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name,
  'phone': instance.phone,
};
