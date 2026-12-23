// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'adha_season_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdhaSeasonResponseDto _$AdhaSeasonResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdhaSeasonResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'hijriYear',
      'isActive',
      'phase',
      'bookingOpensAt',
      'earlyBookingEndsAt',
      'lastBookingDate',
      'eidDate',
      'cancelUntilHoursBefore',
      'days',
      'updatedAt',
      'updatedBy',
    ],
  );
  final val = AdhaSeasonResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    hijriYear: $checkedConvert('hijriYear', (v) => (v as num).toInt()),
    isActive: $checkedConvert('isActive', (v) => v as bool),
    phase: $checkedConvert(
      'phase',
      (v) => $enumDecode(
        _$AdhaPhaseEnumMap,
        v,
        unknownValue: AdhaPhase.unknownDefaultOpenApi,
      ),
    ),
    bookingOpensAt: $checkedConvert(
      'bookingOpensAt',
      (v) => DateTime.parse(v as String),
    ),
    earlyBookingEndsAt: $checkedConvert(
      'earlyBookingEndsAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    lastBookingDate: $checkedConvert('lastBookingDate', (v) => v as String),
    eidDate: $checkedConvert('eidDate', (v) => v as String),
    cancelUntilHoursBefore: $checkedConvert(
      'cancelUntilHoursBefore',
      (v) => (v as num).toInt(),
    ),
    days: $checkedConvert(
      'days',
      (v) => (v as List<dynamic>)
          .map((e) => AdhaDayResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
    updatedAt: $checkedConvert('updatedAt', (v) => DateTime.parse(v as String)),
    updatedBy: $checkedConvert(
      'updatedBy',
      (v) => AdhaUpdatedByResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$AdhaSeasonResponseDtoToJson(
  AdhaSeasonResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'hijriYear': instance.hijriYear,
  'isActive': instance.isActive,
  'phase': _$AdhaPhaseEnumMap[instance.phase]!,
  'bookingOpensAt': instance.bookingOpensAt.toIso8601String(),
  'earlyBookingEndsAt': instance.earlyBookingEndsAt?.toIso8601String(),
  'lastBookingDate': instance.lastBookingDate,
  'eidDate': instance.eidDate,
  'cancelUntilHoursBefore': instance.cancelUntilHoursBefore,
  'days': instance.days.map((e) => e.toJson()).toList(),
  'updatedAt': instance.updatedAt.toIso8601String(),
  'updatedBy': instance.updatedBy.toJson(),
};

const _$AdhaPhaseEnumMap = {
  AdhaPhase.closed: 'closed',
  AdhaPhase.early: 'early',
  AdhaPhase.direct: 'direct',
  AdhaPhase.unknownDefaultOpenApi: 'unknown_default_open_api',
};
