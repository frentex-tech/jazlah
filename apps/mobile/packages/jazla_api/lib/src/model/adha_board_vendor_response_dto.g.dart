// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'adha_board_vendor_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdhaBoardVendorResponseDto _$AdhaBoardVendorResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdhaBoardVendorResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'vendorId',
      'name',
      'booked',
      'capacity',
      'percent',
      'status',
    ],
  );
  final val = AdhaBoardVendorResponseDto(
    vendorId: $checkedConvert('vendorId', (v) => v as String),
    name: $checkedConvert('name', (v) => v as String),
    booked: $checkedConvert('booked', (v) => (v as num).toInt()),
    capacity: $checkedConvert('capacity', (v) => (v as num).toInt()),
    percent: $checkedConvert('percent', (v) => (v as num).toInt()),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$AdhaBoardVendorResponseDtoStatusEnumEnumMap,
        v,
        unknownValue:
            AdhaBoardVendorResponseDtoStatusEnum.unknownDefaultOpenApi,
      ),
    ),
  );
  return val;
});

Map<String, dynamic> _$AdhaBoardVendorResponseDtoToJson(
  AdhaBoardVendorResponseDto instance,
) => <String, dynamic>{
  'vendorId': instance.vendorId,
  'name': instance.name,
  'booked': instance.booked,
  'capacity': instance.capacity,
  'percent': instance.percent,
  'status': _$AdhaBoardVendorResponseDtoStatusEnumEnumMap[instance.status]!,
};

const _$AdhaBoardVendorResponseDtoStatusEnumEnumMap = {
  AdhaBoardVendorResponseDtoStatusEnum.available: 'available',
  AdhaBoardVendorResponseDtoStatusEnum.almostFull: 'almost_full',
  AdhaBoardVendorResponseDtoStatusEnum.full: 'full',
  AdhaBoardVendorResponseDtoStatusEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
