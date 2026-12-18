// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'execute_charity_sacrifice_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

ExecuteCharitySacrificeDto _$ExecuteCharitySacrificeDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('ExecuteCharitySacrificeDto', json, ($checkedConvert) {
  $checkKeys(json, requiredKeys: const ['proofMediaIds']);
  final val = ExecuteCharitySacrificeDto(
    proofMediaIds: $checkedConvert(
      'proofMediaIds',
      (v) => (v as List<dynamic>).map((e) => e as String).toList(),
    ),
  );
  return val;
});

Map<String, dynamic> _$ExecuteCharitySacrificeDtoToJson(
  ExecuteCharitySacrificeDto instance,
) => <String, dynamic>{'proofMediaIds': instance.proofMediaIds};
