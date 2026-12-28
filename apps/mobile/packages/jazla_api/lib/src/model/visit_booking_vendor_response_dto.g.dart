// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'visit_booking_vendor_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VisitBookingVendorResponseDto _$VisitBookingVendorResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VisitBookingVendorResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'name', 'logoUrl', 'isPlatform']);
  final val = VisitBookingVendorResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    logoUrl: $checkedConvert('logoUrl', (v) => v as String?),
    isPlatform: $checkedConvert('isPlatform', (v) => v as bool),
  );
  return val;
});

Map<String, dynamic> _$VisitBookingVendorResponseDtoToJson(
  VisitBookingVendorResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name.toJson(),
  'logoUrl': instance.logoUrl,
  'isPlatform': instance.isPlatform,
};
