// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'visit_booking_animal_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VisitBookingAnimalResponseDto _$VisitBookingAnimalResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VisitBookingAnimalResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'number',
      'status',
      'tagNumber',
      'agreedPriceHalalas',
    ],
  );
  final val = VisitBookingAnimalResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    number: $checkedConvert('number', (v) => v as String),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$ReservedAnimalStatusEnumMap,
        v,
        unknownValue: ReservedAnimalStatus.unknownDefaultOpenApi,
      ),
    ),
    tagNumber: $checkedConvert('tagNumber', (v) => v as String),
    agreedPriceHalalas: $checkedConvert(
      'agreedPriceHalalas',
      (v) => (v as num).toInt(),
    ),
  );
  return val;
});

Map<String, dynamic> _$VisitBookingAnimalResponseDtoToJson(
  VisitBookingAnimalResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'number': instance.number,
  'status': _$ReservedAnimalStatusEnumMap[instance.status]!,
  'tagNumber': instance.tagNumber,
  'agreedPriceHalalas': instance.agreedPriceHalalas,
};

const _$ReservedAnimalStatusEnumMap = {
  ReservedAnimalStatus.reserved: 'reserved',
  ReservedAnimalStatus.depositPaid: 'deposit_paid',
  ReservedAnimalStatus.scheduled: 'scheduled',
  ReservedAnimalStatus.linkedOccasion: 'linked_occasion',
  ReservedAnimalStatus.slaughtered: 'slaughtered',
  ReservedAnimalStatus.cancelled: 'cancelled',
  ReservedAnimalStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};
