// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'public_adha_season_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PublicAdhaSeasonResponseDto _$PublicAdhaSeasonResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PublicAdhaSeasonResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'hijriYear',
      'phase',
      'bookingOpensAt',
      'earlyBookingEndsAt',
      'lastBookingDate',
      'eidDate',
      'cancelUntilHoursBefore',
      'days',
    ],
  );
  final val = PublicAdhaSeasonResponseDto(
    hijriYear: $checkedConvert('hijriYear', (v) => (v as num).toInt()),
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
          .map(
            (e) => PublicAdhaDayResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$PublicAdhaSeasonResponseDtoToJson(
  PublicAdhaSeasonResponseDto instance,
) => <String, dynamic>{
  'hijriYear': instance.hijriYear,
  'phase': _$AdhaPhaseEnumMap[instance.phase]!,
  'bookingOpensAt': instance.bookingOpensAt.toIso8601String(),
  'earlyBookingEndsAt': instance.earlyBookingEndsAt?.toIso8601String(),
  'lastBookingDate': instance.lastBookingDate,
  'eidDate': instance.eidDate,
  'cancelUntilHoursBefore': instance.cancelUntilHoursBefore,
  'days': instance.days.map((e) => e.toJson()).toList(),
};

const _$AdhaPhaseEnumMap = {
  AdhaPhase.closed: 'closed',
  AdhaPhase.early: 'early',
  AdhaPhase.direct: 'direct',
  AdhaPhase.unknownDefaultOpenApi: 'unknown_default_open_api',
};
