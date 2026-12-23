// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'adha_board_slot_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdhaBoardSlotResponseDto _$AdhaBoardSlotResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdhaBoardSlotResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'start',
      'end',
      'booked',
      'capacity',
      'percent',
      'status',
      'byMeatType',
    ],
  );
  final val = AdhaBoardSlotResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    start: $checkedConvert('start', (v) => v as String),
    end: $checkedConvert('end', (v) => v as String),
    booked: $checkedConvert('booked', (v) => (v as num).toInt()),
    capacity: $checkedConvert('capacity', (v) => (v as num).toInt()),
    percent: $checkedConvert('percent', (v) => (v as num).toInt()),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$AdhaBoardSlotResponseDtoStatusEnumEnumMap,
        v,
        unknownValue: AdhaBoardSlotResponseDtoStatusEnum.unknownDefaultOpenApi,
      ),
    ),
    byMeatType: $checkedConvert(
      'byMeatType',
      (v) => (v as List<dynamic>)
          .map(
            (e) => AdhaBoardMeatTypeResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$AdhaBoardSlotResponseDtoToJson(
  AdhaBoardSlotResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'start': instance.start,
  'end': instance.end,
  'booked': instance.booked,
  'capacity': instance.capacity,
  'percent': instance.percent,
  'status': _$AdhaBoardSlotResponseDtoStatusEnumEnumMap[instance.status]!,
  'byMeatType': instance.byMeatType.map((e) => e.toJson()).toList(),
};

const _$AdhaBoardSlotResponseDtoStatusEnumEnumMap = {
  AdhaBoardSlotResponseDtoStatusEnum.available: 'available',
  AdhaBoardSlotResponseDtoStatusEnum.almostFull: 'almost_full',
  AdhaBoardSlotResponseDtoStatusEnum.full: 'full',
  AdhaBoardSlotResponseDtoStatusEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
