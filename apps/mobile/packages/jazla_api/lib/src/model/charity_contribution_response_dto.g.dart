// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'charity_contribution_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CharityContributionResponseDto _$CharityContributionResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CharityContributionResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'sacrifice',
      'shares',
      'amountHalalas',
      'intention',
      'onBehalfOf',
      'status',
      'paidAt',
      'expiresAt',
      'createdAt',
    ],
  );
  final val = CharityContributionResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    sacrifice: $checkedConvert(
      'sacrifice',
      (v) => CharitySacrificeResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    shares: $checkedConvert('shares', (v) => (v as num).toInt()),
    amountHalalas: $checkedConvert('amountHalalas', (v) => (v as num).toInt()),
    intention: $checkedConvert(
      'intention',
      (v) => $enumDecode(
        _$CharityIntentionEnumMap,
        v,
        unknownValue: CharityIntention.unknownDefaultOpenApi,
      ),
    ),
    onBehalfOf: $checkedConvert('onBehalfOf', (v) => v as String?),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$CharityContributionStatusEnumMap,
        v,
        unknownValue: CharityContributionStatus.unknownDefaultOpenApi,
      ),
    ),
    paidAt: $checkedConvert(
      'paidAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    expiresAt: $checkedConvert(
      'expiresAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$CharityContributionResponseDtoToJson(
  CharityContributionResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'sacrifice': instance.sacrifice.toJson(),
  'shares': instance.shares,
  'amountHalalas': instance.amountHalalas,
  'intention': _$CharityIntentionEnumMap[instance.intention]!,
  'onBehalfOf': instance.onBehalfOf,
  'status': _$CharityContributionStatusEnumMap[instance.status]!,
  'paidAt': instance.paidAt?.toIso8601String(),
  'expiresAt': instance.expiresAt?.toIso8601String(),
  'createdAt': instance.createdAt.toIso8601String(),
};

const _$CharityIntentionEnumMap = {
  CharityIntention.self: 'self',
  CharityIntention.onBehalf: 'on_behalf',
  CharityIntention.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$CharityContributionStatusEnumMap = {
  CharityContributionStatus.pendingPayment: 'pending_payment',
  CharityContributionStatus.paid: 'paid',
  CharityContributionStatus.failed: 'failed',
  CharityContributionStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};
