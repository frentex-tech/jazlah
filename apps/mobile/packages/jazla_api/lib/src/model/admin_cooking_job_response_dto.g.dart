// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_cooking_job_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminCookingJobResponseDto _$AdminCookingJobResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminCookingJobResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'orderId',
      'orderNumber',
      'orderType',
      'status',
      'items',
      'quantity',
      'servings',
      'kitchen',
      'zone',
      'dueAt',
      'assignBy',
      'assignedBy',
      'customerNotes',
      'occasionTypeName',
      'vendorName',
      'meatCourier',
      'timestamps',
      'lateMinutes',
    ],
  );
  final val = AdminCookingJobResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    orderId: $checkedConvert('orderId', (v) => v as String),
    orderNumber: $checkedConvert('orderNumber', (v) => v as String),
    orderType: $checkedConvert(
      'orderType',
      (v) => $enumDecode(
        _$OrderTypeEnumMap,
        v,
        unknownValue: OrderType.unknownDefaultOpenApi,
      ),
    ),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$CookingJobStatusEnumMap,
        v,
        unknownValue: CookingJobStatus.unknownDefaultOpenApi,
      ),
    ),
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) =>
                CookingJobItemResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    quantity: $checkedConvert('quantity', (v) => (v as num).toInt()),
    servings: $checkedConvert('servings', (v) => (v as num).toInt()),
    kitchen: $checkedConvert(
      'kitchen',
      (v) => v == null
          ? null
          : CookingNamedRefResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    zone: $checkedConvert(
      'zone',
      (v) => v == null
          ? null
          : CookingNamedRefResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    dueAt: $checkedConvert('dueAt', (v) => DateTime.parse(v as String)),
    assignBy: $checkedConvert('assignBy', (v) => DateTime.parse(v as String)),
    assignedBy: $checkedConvert(
      'assignedBy',
      (v) => $enumDecodeNullable(
        _$CookingAssignedByEnumMap,
        v,
        unknownValue: CookingAssignedBy.unknownDefaultOpenApi,
      ),
    ),
    customerNotes: $checkedConvert('customerNotes', (v) => v as String?),
    occasionTypeName: $checkedConvert(
      'occasionTypeName',
      (v) => v == null
          ? null
          : LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    vendorName: $checkedConvert(
      'vendorName',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    meatCourier: $checkedConvert(
      'meatCourier',
      (v) => v == null
          ? null
          : CookingCourierResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    timestamps: $checkedConvert(
      'timestamps',
      (v) =>
          CookingJobTimestampsResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    lateMinutes: $checkedConvert('lateMinutes', (v) => (v as num?)?.toInt()),
  );
  return val;
});

Map<String, dynamic> _$AdminCookingJobResponseDtoToJson(
  AdminCookingJobResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'orderId': instance.orderId,
  'orderNumber': instance.orderNumber,
  'orderType': _$OrderTypeEnumMap[instance.orderType]!,
  'status': _$CookingJobStatusEnumMap[instance.status]!,
  'items': instance.items.map((e) => e.toJson()).toList(),
  'quantity': instance.quantity,
  'servings': instance.servings,
  'kitchen': instance.kitchen?.toJson(),
  'zone': instance.zone?.toJson(),
  'dueAt': instance.dueAt.toIso8601String(),
  'assignBy': instance.assignBy.toIso8601String(),
  'assignedBy': _$CookingAssignedByEnumMap[instance.assignedBy],
  'customerNotes': instance.customerNotes,
  'occasionTypeName': instance.occasionTypeName?.toJson(),
  'vendorName': instance.vendorName.toJson(),
  'meatCourier': instance.meatCourier?.toJson(),
  'timestamps': instance.timestamps.toJson(),
  'lateMinutes': instance.lateMinutes,
};

const _$OrderTypeEnumMap = {
  OrderType.readyMeat: 'ready_meat',
  OrderType.carcass: 'carcass',
  OrderType.cooked: 'cooked',
  OrderType.occasion: 'occasion',
  OrderType.adha: 'adha',
  OrderType.mixed: 'mixed',
  OrderType.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$CookingJobStatusEnumMap = {
  CookingJobStatus.unassigned: 'unassigned',
  CookingJobStatus.assigned: 'assigned',
  CookingJobStatus.meatPreparing: 'meat_preparing',
  CookingJobStatus.meatSent: 'meat_sent',
  CookingJobStatus.received: 'received',
  CookingJobStatus.cooking: 'cooking',
  CookingJobStatus.ready: 'ready',
  CookingJobStatus.pickedUp: 'picked_up',
  CookingJobStatus.cancelled: 'cancelled',
  CookingJobStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$CookingAssignedByEnumMap = {
  CookingAssignedBy.auto: 'auto',
  CookingAssignedBy.admin: 'admin',
  CookingAssignedBy.unknownDefaultOpenApi: 'unknown_default_open_api',
};
