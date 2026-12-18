// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'admin_charity_contribution_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

AdminCharityContributionPageResponseDto
_$AdminCharityContributionPageResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('AdminCharityContributionPageResponseDto', json, (
      $checkedConvert,
    ) {
      $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
      final val = AdminCharityContributionPageResponseDto(
        items: $checkedConvert(
          'items',
          (v) => (v as List<dynamic>)
              .map(
                (e) => AdminCharityContributionResponseDto.fromJson(
                  e as Map<String, dynamic>,
                ),
              )
              .toList(),
        ),
        nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$AdminCharityContributionPageResponseDtoToJson(
  AdminCharityContributionPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
