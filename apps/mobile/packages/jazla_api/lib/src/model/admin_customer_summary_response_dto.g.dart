// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_customer_summary_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminCustomerSummaryResponseDto _$AdminCustomerSummaryResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminCustomerSummaryResponseDto', json, ($checkedConvert) {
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
    ],
  );
  final val = AdminCustomerSummaryResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert('name', (v) => v as String?),
    phone: $checkedConvert('phone', (v) => v as String),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$AdminCustomerSummaryResponseDtoStatusEnumEnumMap,
        v,
        unknownValue:
            AdminCustomerSummaryResponseDtoStatusEnum.unknownDefaultOpenApi,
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
  );
  return val;
});

Map<String, dynamic> _$AdminCustomerSummaryResponseDtoToJson(
  AdminCustomerSummaryResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name,
  'phone': instance.phone,
  'status':
      _$AdminCustomerSummaryResponseDtoStatusEnumEnumMap[instance.status]!,
  'ordersCount': instance.ordersCount,
  'totalSpentHalalas': instance.totalSpentHalalas,
  'lastOrderAt': instance.lastOrderAt?.toIso8601String(),
  'createdAt': instance.createdAt.toIso8601String(),
};

const _$AdminCustomerSummaryResponseDtoStatusEnumEnumMap = {
  AdminCustomerSummaryResponseDtoStatusEnum.active: 'active',
  AdminCustomerSummaryResponseDtoStatusEnum.blocked: 'blocked',
  AdminCustomerSummaryResponseDtoStatusEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
