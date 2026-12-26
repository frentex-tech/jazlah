// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'remove_feed_post_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

RemoveFeedPostDto _$RemoveFeedPostDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('RemoveFeedPostDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['reasonCode']);
      final val = RemoveFeedPostDto(
        reasonCode: $checkedConvert(
          'reasonCode',
          (v) => $enumDecode(
            _$FeedPostRemovalReasonEnumMap,
            v,
            unknownValue: FeedPostRemovalReason.unknownDefaultOpenApi,
          ),
        ),
        note: $checkedConvert('note', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$RemoveFeedPostDtoToJson(RemoveFeedPostDto instance) =>
    <String, dynamic>{
      'reasonCode': _$FeedPostRemovalReasonEnumMap[instance.reasonCode]!,
      'note': ?instance.note,
    };

const _$FeedPostRemovalReasonEnumMap = {
  FeedPostRemovalReason.prohibitedItem: 'prohibited_item',
  FeedPostRemovalReason.misleading: 'misleading',
  FeedPostRemovalReason.offensiveContent: 'offensive_content',
  FeedPostRemovalReason.fraud: 'fraud',
  FeedPostRemovalReason.duplicate: 'duplicate',
  FeedPostRemovalReason.other: 'other',
  FeedPostRemovalReason.unknownDefaultOpenApi: 'unknown_default_open_api',
};
