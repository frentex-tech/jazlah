// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'visit_vendor_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

VisitVendorResponseDto _$VisitVendorResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('VisitVendorResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'name',
      'logoUrl',
      'coverImageUrl',
      'ratingAverage',
      'ratingCount',
      'city',
      'isPlatform',
      'visitFeeHalalas',
      'feeCreditAvailable',
      'farm',
    ],
  );
  final val = VisitVendorResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert(
      'name',
      (v) => LocalizedTextResponseDto.fromJson(v as Map<String, dynamic>),
    ),
    logoUrl: $checkedConvert('logoUrl', (v) => v as String?),
    coverImageUrl: $checkedConvert('coverImageUrl', (v) => v as String?),
    ratingAverage: $checkedConvert('ratingAverage', (v) => v as num?),
    ratingCount: $checkedConvert('ratingCount', (v) => (v as num?)?.toInt()),
    city: $checkedConvert('city', (v) => v as String?),
    isPlatform: $checkedConvert('isPlatform', (v) => v as bool),
    visitFeeHalalas: $checkedConvert(
      'visitFeeHalalas',
      (v) => (v as num).toInt(),
    ),
    feeCreditAvailable: $checkedConvert('feeCreditAvailable', (v) => v as bool),
    farm: $checkedConvert(
      'farm',
      (v) => VisitFarmResponseDto.fromJson(v as Map<String, dynamic>),
    ),
  );
  return val;
});

Map<String, dynamic> _$VisitVendorResponseDtoToJson(
  VisitVendorResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name.toJson(),
  'logoUrl': instance.logoUrl,
  'coverImageUrl': instance.coverImageUrl,
  'ratingAverage': instance.ratingAverage,
  'ratingCount': instance.ratingCount,
  'city': instance.city,
  'isPlatform': instance.isPlatform,
  'visitFeeHalalas': instance.visitFeeHalalas,
  'feeCreditAvailable': instance.feeCreditAvailable,
  'farm': instance.farm.toJson(),
};
