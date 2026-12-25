// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'apply_feed_seller_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ApplyFeedSellerDto _$ApplyFeedSellerDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('ApplyFeedSellerDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['businessName', 'city', 'typeIds']);
      final val = ApplyFeedSellerDto(
        businessName: $checkedConvert('businessName', (v) => v as String),
        crNumber: $checkedConvert('crNumber', (v) => v as String?),
        city: $checkedConvert('city', (v) => v as String),
        typeIds: $checkedConvert(
          'typeIds',
          (v) => (v as List<dynamic>).map((e) => e as String).toList(),
        ),
        documentMediaId: $checkedConvert(
          'documentMediaId',
          (v) => v as String?,
        ),
        notes: $checkedConvert('notes', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$ApplyFeedSellerDtoToJson(ApplyFeedSellerDto instance) =>
    <String, dynamic>{
      'businessName': instance.businessName,
      'crNumber': ?instance.crNumber,
      'city': instance.city,
      'typeIds': instance.typeIds,
      'documentMediaId': ?instance.documentMediaId,
      'notes': ?instance.notes,
    };
