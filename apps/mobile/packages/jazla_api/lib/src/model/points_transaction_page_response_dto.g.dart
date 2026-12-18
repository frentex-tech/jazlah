// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'points_transaction_page_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

PointsTransactionPageResponseDto _$PointsTransactionPageResponseDtoFromJson(
  Map<String, dynamic> json,
) =>
    $checkedCreate('PointsTransactionPageResponseDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['items', 'nextCursor']);
      final val = PointsTransactionPageResponseDto(
        items: $checkedConvert(
          'items',
          (v) => (v as List<dynamic>)
              .map(
                (e) => PointsTransactionResponseDto.fromJson(
                  e as Map<String, dynamic>,
                ),
              )
              .toList(),
        ),
        nextCursor: $checkedConvert('nextCursor', (v) => v as String?),
      );
      return val;
    });

Map<String, dynamic> _$PointsTransactionPageResponseDtoToJson(
  PointsTransactionPageResponseDto instance,
) => <String, dynamic>{
  'items': instance.items.map((e) => e.toJson()).toList(),
  'nextCursor': instance.nextCursor,
};
