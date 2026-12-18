// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'charity_contribution_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CharityContributionPageResponseDto _$CharityContributionPageResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CharityContributionPageResponseDto', json, (
  $checkedConvert,
) {
  $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
  final val = CharityContributionPageResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) => CharityContributionResponseDto.fromJson(
              e as Map<String, dynamic>,
            ),
          )
          .toList(),
    ),
    nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
  );
  return val;
});

Map<String, dynamic> _$CharityContributionPageResponseDtoToJson(
  CharityContributionPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
