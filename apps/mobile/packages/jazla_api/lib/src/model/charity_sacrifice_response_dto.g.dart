// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'charity_sacrifice_response_dto.dart';

// **************************************************************************
// JsonSerializableGenerator
// **************************************************************************

CharitySacrificeResponseDto _$CharitySacrificeResponseDtoFromJson(
  Map<String, dynamic> json,
) => $checkedCreate('CharitySacrificeResponseDto', json, ($checkedConvert) {
  $checkKeys(
    json,
    requiredKeys: const [
      'id',
      'number',
      'animal',
      'status',
      'totalShares',
      'remainingShares',
      'maxSharesPerContribution',
      'priceHalalasPerShare',
      'executedAt',
      'proof',
      'createdAt',
    ],
  );
  final val = CharitySacrificeResponseDto(
    id: $checkedConvert('id', (v) => v as String),
    number: $checkedConvert('number', (v) => (v as num).toInt()),
    animal: $checkedConvert(
      'animal',
      (v) => $enumDecode(
        _$CharityAnimalEnumMap,
        v,
        unknownValue: CharityAnimal.unknownDefaultOpenApi,
      ),
    ),
    status: $checkedConvert(
      'status',
      (v) => $enumDecode(
        _$CharitySacrificeStatusEnumMap,
        v,
        unknownValue: CharitySacrificeStatus.unknownDefaultOpenApi,
      ),
    ),
    totalShares: $checkedConvert('totalShares', (v) => (v as num).toInt()),
    remainingShares: $checkedConvert(
      'remainingShares',
      (v) => (v as num).toInt(),
    ),
    maxSharesPerContribution: $checkedConvert(
      'maxSharesPerContribution',
      (v) => (v as num).toInt(),
    ),
    priceHalalasPerShare: $checkedConvert(
      'priceHalalasPerShare',
      (v) => (v as num).toInt(),
    ),
    executedAt: $checkedConvert(
      'executedAt',
      (v) => v == null ? null : DateTime.parse(v as String),
    ),
    proof: $checkedConvert(
      'proof',
      (v) => (v as List<dynamic>)
          .map(
            (e) => CharityProofResponseDto.fromJson(e as Map<String, dynamic>),
          )
          .toList(),
    ),
    createdAt: $checkedConvert('createdAt', (v) => DateTime.parse(v as String)),
  );
  return val;
});

Map<String, dynamic> _$CharitySacrificeResponseDtoToJson(
  CharitySacrificeResponseDto instance,
) => <String, dynamic>{
  'id': instance.id,
  'number': instance.number,
  'animal': _$CharityAnimalEnumMap[instance.animal]!,
  'status': _$CharitySacrificeStatusEnumMap[instance.status]!,
  'totalShares': instance.totalShares,
  'remainingShares': instance.remainingShares,
  'maxSharesPerContribution': instance.maxSharesPerContribution,
  'priceHalalasPerShare': instance.priceHalalasPerShare,
  'executedAt': instance.executedAt?.toIso8601String(),
  'proof': instance.proof.map((e) => e.toJson()).toList(),
  'createdAt': instance.createdAt.toIso8601String(),
};

const _$CharityAnimalEnumMap = {
  CharityAnimal.camel: 'camel',
  CharityAnimal.cow: 'cow',
  CharityAnimal.sheep: 'sheep',
  CharityAnimal.unknownDefaultOpenApi: 'unknown_default_open_api',
};

const _$CharitySacrificeStatusEnumMap = {
  CharitySacrificeStatus.open: 'open',
  CharitySacrificeStatus.full: 'full',
  CharitySacrificeStatus.executed: 'executed',
  CharitySacrificeStatus.unknownDefaultOpenApi: 'unknown_default_open_api',
};
