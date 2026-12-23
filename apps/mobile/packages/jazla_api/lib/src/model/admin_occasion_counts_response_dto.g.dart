// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_occasion_counts_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminOccasionCountsResponseDto _$AdminOccasionCountsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate(
  'AdminOccasionCountsResponseDto',
  json,
  ($checkedConvert) {
    $checkKeys(
      json,
      requiredKeys: const [
        'needs_quote',
        'quoted',
        'accepted',
        'deposit_paid',
        'scheduled',
        'fulfilled',
        'cancelled',
        'expired',
        'balanceOverdue',
      ],
    );
    final val = AdminOccasionCountsResponseDto(
      needsQuote: $checkedConvert('needs_quote', (v) => (v as num).toInt()),
      quoted: $checkedConvert('quoted', (v) => (v as num).toInt()),
      accepted: $checkedConvert('accepted', (v) => (v as num).toInt()),
      depositPaid: $checkedConvert('deposit_paid', (v) => (v as num).toInt()),
      scheduled: $checkedConvert('scheduled', (v) => (v as num).toInt()),
      fulfilled: $checkedConvert('fulfilled', (v) => (v as num).toInt()),
      cancelled: $checkedConvert('cancelled', (v) => (v as num).toInt()),
      expired: $checkedConvert('expired', (v) => (v as num).toInt()),
      balanceOverdue: $checkedConvert(
        'balanceOverdue',
        (v) => (v as num).toInt(),
      ),
    );
    return val;
  },
  fieldKeyMap: const {
    'needsQuote': 'needs_quote',
    'depositPaid': 'deposit_paid',
  },
);

Map<String, dynamic> _$AdminOccasionCountsResponseDtoToJson(
  AdminOccasionCountsResponseDto instance,
) => <String, dynamic>{
  'needs_quote': instance.needsQuote,
  'quoted': instance.quoted,
  'accepted': instance.accepted,
  'deposit_paid': instance.depositPaid,
  'scheduled': instance.scheduled,
  'fulfilled': instance.fulfilled,
  'cancelled': instance.cancelled,
  'expired': instance.expired,
  'balanceOverdue': instance.balanceOverdue,
};
