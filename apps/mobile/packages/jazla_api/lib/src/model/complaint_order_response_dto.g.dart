// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'complaint_order_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ComplaintOrderResponseDto _$ComplaintOrderResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ComplaintOrderResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'number',
      'vendorId',
      'vendorName',
      'totalHalalas',
      'refundableHalalas',
    ],
  );
  final val = ComplaintOrderResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    number: $checkedConvert('number', (v) => v as String),
    vendorId: $checkedConvert('vendorId', (v) => v as String),
    vendorName: $checkedConvert('vendorName', (v) => v as String),
    totalHalalas: $checkedConvert('totalHalalas', (v) => (v as num).toInt()),
    refundableHalalas: $checkedConvert(
      'refundableHalalas',
      (v) => (v as num).toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$ComplaintOrderResponseDtoToJson(
  ComplaintOrderResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'number': instance.number,
  'vendorId': instance.vendorId,
  'vendorName': instance.vendorName,
  'totalHalalas': instance.totalHalalas,
  'refundableHalalas': instance.refundableHalalas,
};
