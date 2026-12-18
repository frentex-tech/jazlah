// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_customer_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminCustomerResponseDto _$AdminCustomerResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminCustomerResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'name',
      'phone',
      'status',
      'ordersCount',
      'totalSpentHalalas',
      'lastOrderAt',
      'createdAt',
      'email',
      'walletBalanceHalalas',
      'marketingConsent',
      'blockedReason',
      'blockedAt',
    ],
  );
  final val = AdminCustomerResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert('name', (v) => v as String?),
    phone: $checkedConvert('phone', (v) => v as String),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$AdminCustomerResponseDtoStatusEnumEnumMap,
        v,
        unknownValue: AdminCustomerResponseDtoStatusEnum.unknownDefaultOpenApi,
      ),
    ),
    ordersCount: $checkedConvert('ordersCount', (v) => (v as num).toInt()),
    totalSpentHalalas: $checkedConvert(
      'totalSpentHalalas',
      (v) => (v as num).toInt(),
    ),
    lastOrderAt: $checkedConvert(
      'lastOrderAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
    email: $checkedConvert('email', (v) => v as String?),
    walletBalanceHalalas: $checkedConvert(
      'walletBalanceHalalas',
      (v) => (v as num).toInt(),
    ),
    marketingConsent: $checkedConvert('marketingConsent', (v) => v as bool),
    blockedReason: $checkedConvert('blockedReason', (v) => v as String?),
    blockedAt: $checkedConvert(
      'blockedAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
  );
  return val;
});

Map<String, dynamic> _$AdminCustomerResponseDtoToJson(
  AdminCustomerResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name,
  'phone': instance.phone,
  'status': _$AdminCustomerResponseDtoStatusEnumEnumMap[instance.status]!,
  'ordersCount': instance.ordersCount,
  'totalSpentHalalas': instance.totalSpentHalalas,
  'lastOrderAt': instance.lastOrderAt?.toIso8601String(),
  'createdAt': instance.createdAt.toIso8601String(),
  'email': instance.email,
  'walletBalanceHalalas': instance.walletBalanceHalalas,
  'marketingConsent': instance.marketingConsent,
  'blockedReason': instance.blockedReason,
  'blockedAt': instance.blockedAt?.toIso8601String(),
};

const _$AdminCustomerResponseDtoStatusEnumEnumMap = {
  AdminCustomerResponseDtoStatusEnum.active: 'active',
  AdminCustomerResponseDtoStatusEnum.blocked: 'blocked',
  AdminCustomerResponseDtoStatusEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
