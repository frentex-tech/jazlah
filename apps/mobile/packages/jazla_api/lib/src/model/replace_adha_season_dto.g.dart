// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'replace_adha_season_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ReplaceAdhaSeasonDto _$ReplaceAdhaSeasonDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ReplaceAdhaSeasonDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'hijriYear',
      'bookingOpensAt',
      'earlyBookingEndsAt',
      'lastBookingDate',
      'eidDate',
      'days',
    ],
  );
  final val = ReplaceAdhaSeasonDto(
    hijriYear: $checkedConvert('hijriYear', (v) => (v as num).toInt()),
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
      (v) => (v as num?)?.toInt() ?? 48,
    ),
    days: $checkedConvert(
      'days',
      (v) => (v as List<dynamic>)
          .map((e) => AdhaDayDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$ReplaceAdhaSeasonDtoToJson(
  ReplaceAdhaSeasonDto instance,
) => <String, dynamic>{
  'hijriYear': instance.hijriYear,
  'bookingOpensAt': instance.bookingOpensAt.toIso8601String(),
  'earlyBookingEndsAt': instance.earlyBookingEndsAt?.toIso8601String(),
  'lastBookingDate': instance.lastBookingDate,
  'eidDate': instance.eidDate,
  'cancelUntilHoursBefore': ?instance.cancelUntilHoursBefore,
  'days': instance.days.map((e) => e.toJson()).toList(),
};
