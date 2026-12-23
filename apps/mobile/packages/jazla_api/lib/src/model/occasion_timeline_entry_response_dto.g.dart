// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'occasion_timeline_entry_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

OccasionTimelineEntryResponseDto _$OccasionTimelineEntryResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('OccasionTimelineEntryResponseDto', json, (
  $checkedConvert,
) {
  $checkKeys(json, requiredKeys: const ['kind', 'at', 'actor', 'note']);
  final val = OccasionTimelineEntryResponseDto(
    kind: $checkedConvert(
      'kind',
      (v) => $enumDecode(
        _$OccasionTimelineKindEnumMap,
        v,
        unknownValue: OccasionTimelineKind.unknownDefaultOpenApi,
      ),
    ),
    at: $checkedConvert('at', (v) => DateTime.parse(v as String)),
    actor: $checkedConvert(
      'actor',
      (v) =>
          OccasionTimelineActorResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    note: $checkedConvert('note', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$OccasionTimelineEntryResponseDtoToJson(
  OccasionTimelineEntryResponseDto instance,
) => <String, dynamic>{
  'kind': _$OccasionTimelineKindEnumMap[instance.kind]!,
  'at': instance.at.toIso8601String(),
  'actor': instance.actor.toJson(),
  'note': instance.note,
};

const _$OccasionTimelineKindEnumMap = {
  OccasionTimelineKind.created: 'created',
  OccasionTimelineKind.quoted: 'quoted',
  OccasionTimelineKind.changeRequested: 'change_requested',
  OccasionTimelineKind.accepted: 'accepted',
  OccasionTimelineKind.expired: 'expired',
  OccasionTimelineKind.depositPaid: 'deposit_paid',
  OccasionTimelineKind.balancePaid: 'balance_paid',
  OccasionTimelineKind.paidFull: 'paid_full',
  OccasionTimelineKind.balanceCod: 'balance_cod',
  OccasionTimelineKind.balanceOverdue: 'balance_overdue',
  OccasionTimelineKind.fulfilled: 'fulfilled',
  OccasionTimelineKind.cancelled: 'cancelled',
  OccasionTimelineKind.rejected: 'rejected',
  OccasionTimelineKind.unknownDefaultOpenApi: 'unknown_default_open_api',
};
