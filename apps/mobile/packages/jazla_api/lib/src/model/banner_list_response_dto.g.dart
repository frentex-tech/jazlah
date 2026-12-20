// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'banner_list_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

BannerListResponseDto _$BannerListResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('BannerListResponseDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['items']);
  final val = BannerListResponseDto(
    items: $checkedConvert(
      'items',
      (v) => (v as List<dynamic>)
          .map((e) => BannerResponseDto.fromJson(e as Map<String, dynamic>))
          .toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$BannerListResponseDtoToJson(
  BannerListResponseDto instance,
) => <String, dynamic>{'items': instance.items.map((e) => e.toJson()).toList()};
