// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'kitchen_job_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

KitchenJobResponseDto _$KitchenJobResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('KitchenJobResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'orderNumber',
      'status',
      'boardColumn',
      'items',
      'quantity',
      'servings',
      'dueAt',
      'customerNotes',
      'vendorName',
      'occasionTypeName',
      'meatCourier',
      'courier',
      'timestamps',
      'lateMinutes',
    ],
  );
  final val = KitchenJobResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    orderNumber: $checkedConvert('orderNumber', (v) => v as String),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$CookingJobStatusEnumMap,
        v,
        unknownValue: CookingJobStatus.unknownDefaultOpenApi,
      ),
    ),
    boardColumn: $checkedConvert(
      'boardColumn',
      (v) => $enumDecodeNullable(
        _$KitchenBoardColumnEnumMap,
        v,
        unknownValue: KitchenBoardColumn.unknownDefaultOpenApi,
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
    dueAt: $checkedConvert('dueAt', (v) => DateTime.parse(v as String)),
    customerNotes: $checkedConvert('customerNotes', (v) => v as String?),
    vendorName: $checkedConvert(
      'vendorName',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    occasionTypeName: $checkedConvert(
      'occasionTypeName',
      (v) => v == null
          ? null
          : LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    meatCourier: $checkedConvert(
      'meatCourier',
      (v) => v == null
          ? null
          : CookingCourierResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    courier: $checkedConvert(
      'courier',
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

Map<String, dynamic> _$KitchenJobResponseDtoToJson(
  KitchenJobResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'orderNumber': instance.orderNumber,
  'status': _$CookingJobStatusEnumMap[instance.status]!,
  'boardColumn': _$KitchenBoardColumnEnumMap[instance.boardColumn],
  'items': instance.items.map((e) => e.toJson()).toList(),
  'quantity': instance.quantity,
  'servings': instance.servings,
  'dueAt': instance.dueAt.toIso8601String(),
  'customerNotes': instance.customerNotes,
  'vendorName': instance.vendorName.toJson(),
  'occasionTypeName': instance.occasionTypeName?.toJson(),
  'meatCourier': instance.meatCourier?.toJson(),
  'courier': instance.courier?.toJson(),
  'timestamps': instance.timestamps.toJson(),
  'lateMinutes': instance.lateMinutes,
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

const _$KitchenBoardColumnEnumMap = {
  KitchenBoardColumn.new_: 'new',
  KitchenBoardColumn.cooking: 'cooking',
  KitchenBoardColumn.ready: 'ready',
  KitchenBoardColumn.handedOver: 'handed_over',
  KitchenBoardColumn.unknownDefaultOpenApi: 'unknown_default_open_api',
};
