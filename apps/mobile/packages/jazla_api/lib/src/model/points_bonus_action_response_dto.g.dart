// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'points_bonus_action_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PointsBonusActionResponseDto _$PointsBonusActionResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PointsBonusActionResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['action', 'points']);
  final val = PointsBonusActionResponseDto(
    action: $checkedConvert(
      'action',
      (v) => $enumDecode(
        _$PointsBonusActionResponseDtoActionEnumEnumMap,
        v,
        unknownValue:
            PointsBonusActionResponseDtoActionEnum.unknownDefaultOpenApi,
      ),
    ),
    points: $checkedConvert('points', (v) => (v as num).toInt()),
  );
  return val;
});

Map<String, dynamic> _$PointsBonusActionResponseDtoToJson(
  PointsBonusActionResponseDto instance,
) => <String, dynamic>{
  'action': _$PointsBonusActionResponseDtoActionEnumEnumMap[instance.action]!,
  'points': instance.points,
};

const _$PointsBonusActionResponseDtoActionEnumEnumMap = {
  PointsBonusActionResponseDtoActionEnum.storyPublished: 'story_published',
  PointsBonusActionResponseDtoActionEnum.rating: 'rating',
  PointsBonusActionResponseDtoActionEnum.referral: 'referral',
  PointsBonusActionResponseDtoActionEnum.charityContribution:
      'charity_contribution',
  PointsBonusActionResponseDtoActionEnum.unknownDefaultOpenApi:
      'unknown_default_open_api',
};
