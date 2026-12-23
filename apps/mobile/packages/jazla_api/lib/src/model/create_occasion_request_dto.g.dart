// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_occasion_request_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateOccasionRequestDto _$CreateOccasionRequestDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CreateOccasionRequestDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'typeId',
      'hostName',
      'eventDate',
      'window',
      'fulfilment',
      'lines',
    ],
  );
  final val = CreateOccasionRequestDto(
    typeId: $checkedConvert('typeId', (v) => v as String),
    hostName: $checkedConvert('hostName', (v) => v as String),
    guestCount: $checkedConvert('guestCount', (v) => (v as num?)?.toInt()),
    eventDate: $checkedConvert('eventDate', (v) => v as String),
    window: $checkedConvert(
      'window',
      (v) => TimeWindowDto.fromJson(v as Map<String, dynamic>),
    ),
    fulfilment: $checkedConvert(
      'fulfilment',
      (v) => $enumDecode(
        _$OccasionFulfilmentEnumMap,
        v,
        unknownValue: OccasionFulfilment.unknownDefaultOpenApi,
      ),
    ),
    addressId: $checkedConvert('addressId', (v) => v as String?),
    locationNote: $checkedConvert('locationNote', (v) => v as String?),
    lines: $checkedConvert(
      'lines',
      (v) => (v as List<dynamic>)
          .map((e) => OccasionLineInputDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    notes: $checkedConvert('notes', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$CreateOccasionRequestDtoToJson(
  CreateOccasionRequestDto instance,
) => <String, dynamic>{
  'typeId': instance.typeId,
  'hostName': instance.hostName,
  'guestCount': ?instance.guestCount,
  'eventDate': instance.eventDate,
  'window': instance.window.toJson(),
  'fulfilment': _$OccasionFulfilmentEnumMap[instance.fulfilment]!,
  'addressId': ?instance.addressId,
  'locationNote': ?instance.locationNote,
  'lines': instance.lines.map((e) => e.toJson()).toList(),
  'notes': ?instance.notes,
};

const _$OccasionFulfilmentEnumMap = {
  OccasionFulfilment.delivery: 'delivery',
  OccasionFulfilment.pickup: 'pickup',
  OccasionFulfilment.unknownDefaultOpenApi: 'unknown_default_open_api',
};
