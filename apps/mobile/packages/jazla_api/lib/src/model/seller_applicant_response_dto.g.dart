// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'seller_applicant_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

SellerApplicantResponseDto _$SellerApplicantResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('SellerApplicantResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const ['id', 'name', 'phone', 'isFeedSeller', 'feedBanned'],
  );
  final val = SellerApplicantResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    name: $checkedConvert('name', (v) => v as String?),
    phone: $checkedConvert('phone', (v) => v as String?),
    isFeedSeller: $checkedConvert('isFeedSeller', (v) => v as bool),
    feedBanned: $checkedConvert('feedBanned', (v) => v as bool),
  );
  return val;
});

Map<String, dynamic> _$SellerApplicantResponseDtoToJson(
  SellerApplicantResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'name': instance.name,
  'phone': instance.phone,
  'isFeedSeller': instance.isFeedSeller,
  'feedBanned': instance.feedBanned,
};
