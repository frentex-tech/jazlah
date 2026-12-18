// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'complaint_customer_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ComplaintCustomerResponseDto _$ComplaintCustomerResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ComplaintCustomerResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['id', 'name', 'phone']);
  final val = ComplaintCustomerResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert('name', (v) => v as String?),
    phone: $checkedConvert('phone', (v) => v as String),
  );
  return val;
});

Map<String, dynamic> _$ComplaintCustomerResponseDtoToJson(
  ComplaintCustomerResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name,
  'phone': instance.phone,
};
