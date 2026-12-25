// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'feed_buy_requester_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

FeedBuyRequesterResponseDto _$FeedBuyRequesterResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('FeedBuyRequesterResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['firstName']);
  final val = FeedBuyRequesterResponseDto(
    firstName: $checkedConvert('firstName', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$FeedBuyRequesterResponseDtoToJson(
  FeedBuyRequesterResponseDto instance,
) => <String, dynamic>{'firstName': instance.firstName};
