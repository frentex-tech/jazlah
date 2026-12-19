// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'public_banner_list_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PublicBannerListResponseDto _$PublicBannerListResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('PublicBannerListResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items']);
  final val = PublicBannerListResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map(
            (e) => PublicBannerResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$PublicBannerListResponseDtoToJson(
  PublicBannerListResponseDto instance,
) => <String, dynamic>{'items': instance.items.map((e) => e.toJson()).toList()};
