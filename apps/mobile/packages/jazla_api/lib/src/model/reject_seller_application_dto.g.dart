// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reject_seller_application_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

RejectSellerApplicationDto _$RejectSellerApplicationDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('RejectSellerApplicationDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['reasonCode']);
  final val = RejectSellerApplicationDto(
    reasonCode: $checkedConvert(
      'reasonCode',
      (v) => $enumDecode(
        _$FeedSellerRejectionReasonEnumMap,
        v,
        unknownValue: FeedSellerRejectionReason.unknownDefaultOpenApi,
      ),
    ),
    note: $checkedConvert('note', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$RejectSellerApplicationDtoToJson(
  RejectSellerApplicationDto instance,
) => <String, dynamic>{
  'reasonCode': _$FeedSellerRejectionReasonEnumMap[instance.reasonCode]!,
  'note': ?instance.note,
};

const _$FeedSellerRejectionReasonEnumMap = {
  FeedSellerRejectionReason.incompleteInfo: 'incomplete_info',
  FeedSellerRejectionReason.invalidRegistration: 'invalid_registration',
  FeedSellerRejectionReason.notFeedBusiness: 'not_feed_business',
  FeedSellerRejectionReason.other: 'other',
  FeedSellerRejectionReason.unknownDefaultOpenApi: 'unknown_default_open_api',
};
