// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_charity_contribution_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminCharityContributionResponseDto
_$AdminCharityContributionResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminCharityContributionResponseDto', json, (
  $checkedConvert,
) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'customerId',
      'customerName',
      'shares',
      'amountHalalas',
      'intention',
      'onBehalfOf',
      'status',
      'paidAt',
      'createdAt',
    ],
  );
  final val = AdminCharityContributionResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    customerId: $checkedConvert('customerId', (v) => v as String),
    customerName: $checkedConvert('customerName', (v) => v as String?),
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
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$AdminCharityContributionResponseDtoToJson(
  AdminCharityContributionResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'customerId': instance.customerId,
  'customerName': instance.customerName,
  'shares': instance.shares,
  'amountHalalas': instance.amountHalalas,
  'intention': _$CharityIntentionEnumMap[instance.intention]!,
  'onBehalfOf': instance.onBehalfOf,
  'status': _$CharityContributionStatusEnumMap[instance.status]!,
  'paidAt': instance.paidAt?.toIso8601String(),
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
