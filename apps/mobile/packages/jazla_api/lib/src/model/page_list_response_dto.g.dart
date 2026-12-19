// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'page_list_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PageListResponseDto _$PageListResponseDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('PageListResponseDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['items']);
      final val = PageListResponseDto(
        items: $checkedConvert(
          'items',
          (v) => (v as List<dynamic>)
              .map((e) => PageResponseDto.fromJson(e as Map<String, dynamic>))
              .toList(),
        ),
      );
      return val;
    });

Map<String, dynamic> _$PageListResponseDtoToJson(
  PageListResponseDto instance,
) => <String, dynamic>{'items': instance.items.map((e) => e.toJson()).toList()};
