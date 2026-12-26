// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_feed_seller_application_counts_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminFeedSellerApplicationCountsResponseDto
_$AdminFeedSellerApplicationCountsResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('AdminFeedSellerApplicationCountsResponseDto', json, (
  $checkedConvert,
) {
  $checkKeys(json, requiredKeys: const ['pending', 'approved', 'rejected']);
  final val = AdminFeedSellerApplicationCountsResponseDto(
    pending: $checkedConvert('pending', (v) => (v as num).toInt()),
    approved: $checkedConvert('approved', (v) => (v as num).toInt()),
    rejected: $checkedConvert('rejected', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$AdminFeedSellerApplicationCountsResponseDtoToJson(
  AdminFeedSellerApplicationCountsResponseDto instance,
) => <String, dynamic>{
  'pending': instance.pending,
  'approved': instance.approved,
  'rejected': instance.rejected,
};
