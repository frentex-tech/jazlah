// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'reject_product_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

RejectProductDto _$RejectProductDtoFromJson(Map<String, dynamic> json) =>
    $checkedCreate('RejectProductDto', json, ($checkedConvert) {
      $checkKeys(json, requiredKeys: const ['submittedAt', 'reason']);
      final val = RejectProductDto(
        submittedAt: $checkedConvert(
          'submittedAt',
          (v) => DateTime.parse(v as String),
        ),
        reason: $checkedConvert('reason', (v) => v as String),
      );
      return val;
    });

Map<String, dynamic> _$RejectProductDtoToJson(RejectProductDto instance) =>
    <String, dynamic>{
      'submittedAt': instance.submittedAt.toIso8601String(),
      'reason': instance.reason,
    };
