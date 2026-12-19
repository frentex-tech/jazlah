// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'create_rating_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CreateRatingDto _$CreateRatingDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('CreateRatingDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['orderStars', 'vendorStars']);
      final val = CreateRatingDto(
        orderStars: $checkedConvert('orderStars', (v) => (v as num).toInt()),
        vendorStars: $checkedConvert('vendorStars', (v) => (v as num).toInt()),
        deliveryStars: $checkedConvert(
          'deliveryStars',
          (v) => (v as num?)?.toInt(),
        ),
        comment: $checkedConvert('comment', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$CreateRatingDtoToJson(CreateRatingDto instance) =>
    <String, dynamic>{
      'orderStars': instance.orderStars,
      'vendorStars': instance.vendorStars,
      'deliveryStars': ?instance.deliveryStars,
      'comment': ?instance.comment,
    };
