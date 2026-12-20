// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_rating_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminRatingResponseDto _$AdminRatingResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminRatingResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'orderId',
      'orderNumber',
      'vendorId',
      'customerId',
      'authorName',
      'orderStars',
      'vendorStars',
      'deliveryStars',
      'comment',
      'isHidden',
      'hiddenReason',
      'hiddenAt',
      'createdAt',
    ],
  );
  final val = AdminRatingResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    orderId: $checkedConvert('orderId', (v) => v as String),
    orderNumber: $checkedConvert('orderNumber', (v) => v as String),
    vendorId: $checkedConvert('vendorId', (v) => v as String),
    customerId: $checkedConvert('customerId', (v) => v as String),
    authorName: $checkedConvert('authorName', (v) => v as String),
    orderStars: $checkedConvert('orderStars', (v) => (v as num).toInt()),
    vendorStars: $checkedConvert('vendorStars', (v) => (v as num).toInt()),
    deliveryStars: $checkedConvert(
      'deliveryStars',
      (v) => (v as num?)?.toInt(),
    ),
    comment: $checkedConvert('comment', (v) => v as String?),
    isHidden: $checkedConvert('isHidden', (v) => v as bool),
    hiddenReason: $checkedConvert('hiddenReason', (v) => v as String?),
    hiddenAt: $checkedConvert(
      'hiddenAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$AdminRatingResponseDtoToJson(
  AdminRatingResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'orderId': instance.orderId,
  'orderNumber': instance.orderNumber,
  'vendorId': instance.vendorId,
  'customerId': instance.customerId,
  'authorName': instance.authorName,
  'orderStars': instance.orderStars,
  'vendorStars': instance.vendorStars,
  'deliveryStars': instance.deliveryStars,
  'comment': instance.comment,
  'isHidden': instance.isHidden,
  'hiddenReason': instance.hiddenReason,
  'hiddenAt': instance.hiddenAt?.toIso8601String(),
  'createdAt': instance.createdAt.toIso8601String(),
};
