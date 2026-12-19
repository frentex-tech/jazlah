// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'rating_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

RatingResponseDto _$RatingResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('RatingResponseDto', json, ($checkedConvert) {
      $checkKeys(
        json,
        requiredKeys: const [
          'id',
          'orderId',
          'orderStars',
          'vendorStars',
          'deliveryStars',
          'comment',
          'createdAt',
        ],
      );
      final val = RatingResponseDto(
        id: $checkedConvert('id', (v) => v as String),
        orderId: $checkedConvert('orderId', (v) => v as String),
        orderStars: $checkedConvert('orderStars', (v) => (v as num).toInt()),
        vendorStars: $checkedConvert('vendorStars', (v) => (v as num).toInt()),
        deliveryStars: $checkedConvert(
          'deliveryStars',
          (v) => (v as num?)?.toInt(),
        ),
        comment: $checkedConvert('comment', (v) => v as String?),
        createdAt: $checkedConvert(
          'createdAt',
          (v) => DateTime.parse(v as String),
        ),
      );
      return val;
    });

Map<String, dynamic> _$RatingResponseDtoToJson(RatingResponseDto instance) =>
    <String, dynamic>{
      'id': instance.id,
      'orderId': instance.orderId,
      'orderStars': instance.orderStars,
      'vendorStars': instance.vendorStars,
      'deliveryStars': instance.deliveryStars,
      'comment': instance.comment,
      'createdAt': instance.createdAt.toIso8601String(),
    };
