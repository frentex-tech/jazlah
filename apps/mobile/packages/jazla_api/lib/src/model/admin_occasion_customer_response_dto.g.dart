// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_occasion_customer_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminOccasionCustomerResponseDto _$AdminOccasionCustomerResponseDtoFromJson(
  Map<String, dynamic> json,
) =>
    $checkedCreate('AdminOccasionCustomerResponseDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['id', 'name', 'phone']);
      final val = AdminOccasionCustomerResponseDto(
        id: $checkedConvert('id', (v) => v as String),
        name: $checkedConvert('name', (v) => v as String?),
        phone: $checkedConvert('phone', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$AdminOccasionCustomerResponseDtoToJson(
  AdminOccasionCustomerResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name,
  'phone': instance.phone,
};
